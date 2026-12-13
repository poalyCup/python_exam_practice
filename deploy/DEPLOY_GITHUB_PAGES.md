# GitHub Pages 发布与跨设备云同步部署指南（免域名 · 免填 Token）

本目录支持直接上传到 GitHub 并发布为 `*.github.io` 静态页面，通过 **GitHub OAuth 一键登录 + 个人免费私有（Secret）Gist** 实现电脑、手机、平板跨设备自动同步学习记录（刷题答案、错题本、收藏夹、模拟考记录、代码实验室工作区）。

---

## 整体架构

```text
[手机 / 电脑浏览器: https://<用户名>.github.io/<仓库名>/]
   │  点击「GitHub 登录同步」
   ├──> 1. 跳转 GitHub 官方授权页 (仅申请 scope=gist)
   ├──> 2. 携带临时 ?code=... 跳回你的 github.io
   ├──> 3. 调用无状态 OAuth 换密接口 (25行函数，仅转发 code + client_secret 换 token，不存库)
   └──> 4. 浏览器把 token 存在本地 localStorage，直连 api.github.com 读写私有 Gist
```

---

## 部署步骤（约 5 分钟，全免费、无需买域名）

### 第 1 步：创建 GitHub 仓库并开启 Pages

1. 在 GitHub 新建一个公开仓库（例如 `python-08074-practice`）。
   > **为什么要公开仓库？** GitHub 免费账号仅对公开仓库提供免费的 GitHub Pages；网页里只包含前端题库代码，不包含任何密钥或你的个人学习数据。
2. 将 `python_exam_practice/` 目录内的**全部内容**（包含隐藏文件 `.nojekyll` 和 `.github/workflows/deploy-pages.yml`）作为该仓库的根目录推送上去：
   ```bash
   cd python_exam_practice
   git init
   git add .
   git commit -m "feat: initial 08074 practice site with GitHub Gist sync"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```
3. 打开仓库 **Settings → Pages → Source**，选择 **GitHub Actions**（本目录已自带 `.github/workflows/deploy-pages.yml`，每次推送 `main` 会自动构建发布）。
4. 发布成功后，记录你的访问地址：`https://<你的用户名>.github.io/<仓库名>/`。

---

### 第 2 步：创建一个 GitHub OAuth App

1. 打开 GitHub **Settings → Developer settings → OAuth Apps → New OAuth App**。
2. 填写：
   - **Application name**：`08074 Python 自考刷题站`（任意名称）
   - **Homepage URL**：`https://<你的用户名>.github.io/<仓库名>/`
   - **Authorization callback URL**：`https://<你的用户名>.github.io/<仓库名>/`
3. 创建后记录 **Client ID**，并点击 **Generate a new client secret** 生成并保存 **Client Secret**（只显示一次）。

---

### 第 3 步：部署无状态 OAuth 换密接口（任选其一，自带免费 HTTPS 域名）

#### 方式 A：Supabase Edge Function（推荐，国内直连通常较稳定）
1. 登录 Supabase 创建一个免费项目，无需建任何数据库表。
2. 新建一个 Edge Function（例如命名为 `gh-oauth`），把 [deploy/oauth-relay/supabase-edge-function.ts](./oauth-relay/supabase-edge-function.ts) 的内容粘贴进去。
3. 在 Function 的 **Settings / Secrets** 中配置 3 个环境变量：
   - `GITHUB_CLIENT_ID`：第 2 步获取的 Client ID
   - `GITHUB_CLIENT_SECRET`：第 2 步获取的 Client Secret
   - `ALLOWED_ORIGINS`：`https://<你的用户名>.github.io`（注意只写到域名根，不要带末尾斜杠和仓库路径；如需本地 `http://localhost:8000` 调试，可用英文逗号追加 `,http://localhost:8000`）
4. **重要**：关闭该函数的 JWT 校验（因为前端尚未登录 Supabase）：
   - 在控制台部署界面关闭 **Verify JWT**，或使用 CLI 部署时加上 `--no-verify-jwt`：
     ```bash
     supabase functions deploy gh-oauth --no-verify-jwt
     ```
5. 部署后得到免费接口地址：`https://<你的项目ID>.supabase.co/functions/v1/gh-oauth`。

#### 方式 B：Cloudflare Workers / Deno Deploy（备选）
- **Cloudflare Workers**：新建 Worker，粘贴 [deploy/oauth-relay/cloudflare-worker.js](./oauth-relay/cloudflare-worker.js)，在 **Settings → Variables and Secrets** 配置 `GITHUB_CLIENT_ID`、`GITHUB_CLIENT_SECRET`（加密 Secret）和 `ALLOWED_ORIGINS`（`https://<你的用户名>.github.io`），部署后拿到 `https://<worker>.<子域>.workers.dev`。
- **Deno Deploy**：新建 Playground / Project，粘贴 [deploy/oauth-relay/supabase-edge-function.ts](./oauth-relay/supabase-edge-function.ts)，同样配置上述 3 个环境变量，拿到 `https://<项目>.deno.dev`。

---

### 第 4 步：回填前端配置并推送上线

1. 编辑 [js/sync_config.js](../js/sync_config.js)：
   ```js
   window.EAL_SYNC_CONFIG = {
     githubClientId: "你的_Client_ID",
     oauthExchangeUrl: "你的_OAuth_换密接口_HTTPS_URL",
     gistFilename: "eal_py08074_progress_v1.json",
     gistDescription: "[08074-Python-Exam] 计算机高级程序设计自考学习进度存档",
     autoSyncDebounceMs: 2500
   };
   ```
   > 说明：`githubClientId` 与 `oauthExchangeUrl` 属于公开客户端配置，**不包含 Client Secret**，可安全提交到公开仓库。这样所有设备无需任何手动配置即可直接登录。
2. 提交并推送到 GitHub：
   ```bash
   git add js/sync_config.js
   git commit -m "chore: configure GitHub OAuth sync"
   git push
   ```

---

## 日常跨设备使用方式

1. **电脑端**：打开 `https://<你的用户名>.github.io/<仓库名>/` → 点击右上角 **「GitHub 登录同步」** → 在 GitHub 页面点击 **Authorize** 同意授权。网页会自动在你账号下创建（或复用）一个私有 Secret Gist 并上传当前进度。
2. **手机 / 平板端**：打开同一个 `github.io` 链接 → 同样点 **「GitHub 登录同步」** 授权同一 GitHub 账号 → 自动拉取并合并云端学习记录。
3. **冲突保护**：两台设备先后做不同章节不会互相覆盖；已移除错题、取消收藏、重置练习、清空全部记录均带有时间戳元数据，跨设备同步不会“复活”已删除的数据。
4. **离线兜底**：本地双击 `file://.../index.html` 打开时自动切换为纯本地存储模式；在线网络波动时进度仍会先存于当前设备 `localStorage`，联网后自动补传。
