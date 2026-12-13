// 无状态 GitHub OAuth 换密接口（适用于 Supabase Edge Functions / Deno Deploy）
// 环境变量配置：
// - GITHUB_CLIENT_ID: GitHub OAuth App 的 Client ID
// - GITHUB_CLIENT_SECRET: GitHub OAuth App 的 Client Secret
// - ALLOWED_ORIGINS: 允许跨域访问的前端 Origin 列表（英文逗号分隔），例如:
//   https://yourname.github.io,http://localhost:8000

const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";

function parseAllowedOrigins(raw: string | undefined): string[] {
  return String(raw || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function resolveCorsOrigin(reqOrigin: string | null, allowed: string[]): string {
  if (!reqOrigin) return "";
  const cleanOrigin = reqOrigin.trim().replace(/\/+$/, "");
  if (allowed.includes("*")) return cleanOrigin;
  return allowed.includes(cleanOrigin) ? cleanOrigin : "";
}

function jsonResponse(body: unknown, status: number, corsOrigin: string): Response {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  if (corsOrigin) {
    headers["Access-Control-Allow-Origin"] = corsOrigin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Accept";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req: Request) => {
  const allowedOrigins = parseAllowedOrigins(Deno.env.get("ALLOWED_ORIGINS"));
  const corsOrigin = resolveCorsOrigin(req.headers.get("Origin"), allowedOrigins);

  if (req.method === "OPTIONS") {
    if (!corsOrigin) {
      return jsonResponse({ error: "origin_not_allowed" }, 403, "");
    }
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": corsOrigin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      },
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405, corsOrigin);
  }

  if (!corsOrigin) {
    return jsonResponse({ error: "origin_not_allowed" }, 403, "");
  }

  const clientId = Deno.env.get("GITHUB_CLIENT_ID") || "";
  const clientSecret = Deno.env.get("GITHUB_CLIENT_SECRET") || "";
  if (!clientId || !clientSecret) {
    return jsonResponse({ error: "oauth_not_configured" }, 500, corsOrigin);
  }

  let payload: { code?: string; redirect_uri?: string } = {};
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400, corsOrigin);
  }

  const code = String(payload.code || "").trim();
  const redirectUri = String(payload.redirect_uri || "").trim();
  if (!code) {
    return jsonResponse({ error: "missing_code" }, 400, corsOrigin);
  }

  const ghResp = await fetch(GITHUB_TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      ...(redirectUri ? { redirect_uri: redirectUri } : {}),
    }),
  });

  const ghData = await ghResp.json().catch(() => ({}));
  if (!ghResp.ok || !ghData.access_token) {
    return jsonResponse(
      {
        error: ghData.error || "token_exchange_failed",
        error_description: ghData.error_description || "GitHub OAuth 换取令牌失败",
      },
      400,
      corsOrigin,
    );
  }

  return jsonResponse(
    {
      access_token: ghData.access_token,
      token_type: ghData.token_type || "bearer",
      scope: ghData.scope || "gist",
    },
    200,
    corsOrigin,
  );
});
