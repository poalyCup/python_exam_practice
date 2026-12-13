// 无状态 GitHub OAuth 换密接口（适用于 Cloudflare Workers）
// 环境变量 / Secrets 配置：
// - GITHUB_CLIENT_ID: GitHub OAuth App 的 Client ID
// - GITHUB_CLIENT_SECRET: GitHub OAuth App 的 Client Secret
// - ALLOWED_ORIGINS: 允许跨域访问的前端 Origin 列表（英文逗号分隔），例如:
//   https://yourname.github.io,http://localhost:8000

const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";

function parseAllowedOrigins(raw) {
  return String(raw || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function resolveCorsOrigin(reqOrigin, allowed) {
  if (!reqOrigin) return "";
  const cleanOrigin = reqOrigin.trim().replace(/\/+$/, "");
  if (allowed.includes("*")) return cleanOrigin;
  return allowed.includes(cleanOrigin) ? cleanOrigin : "";
}

function jsonResponse(body, status, corsOrigin) {
  const headers = {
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

export default {
  async fetch(request, env) {
    const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);
    const corsOrigin = resolveCorsOrigin(request.headers.get("Origin"), allowedOrigins);

    if (request.method === "OPTIONS") {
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

    if (request.method !== "POST") {
      return jsonResponse({ error: "method_not_allowed" }, 405, corsOrigin);
    }

    if (!corsOrigin) {
      return jsonResponse({ error: "origin_not_allowed" }, 403, "");
    }

    if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
      return jsonResponse({ error: "oauth_not_configured" }, 500, corsOrigin);
    }

    let payload = {};
    try {
      payload = await request.json();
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
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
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
  },
};
