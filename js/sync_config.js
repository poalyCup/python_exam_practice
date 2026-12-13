// GitHub OAuth + Secret Gist 跨设备同步配置
// 说明：Client ID 和 OAuth 换密接口 URL 均为公开客户端配置（不含 Client Secret），
// 填写后推送到 GitHub Pages，所有设备打开网页即可直接点击「GitHub 登录同步」，无需再填任何 Token。
window.EAL_SYNC_CONFIG = {
  // GitHub OAuth App 的 Client ID（在 GitHub Developer Settings -> OAuth Apps 创建后获取）
  githubClientId: "Ov23liqVSipFypmT9s76",

  // 无状态 OAuth 换密接口地址（部署 deploy/oauth-relay/ 中的脚本后获得的免费 HTTPS 地址）
  // 例如：https://your-project.supabase.co/functions/v1/gh-oauth
  // 或：https://your-worker.workers.dev
  oauthExchangeUrl: "https://nxycyzmekvrinixsnfte.supabase.co/functions/v1/gh-oath",

  // 个人私有 Gist 存档文件名与描述标识（用于跨设备自动定位同一份云存档）
  gistFilename: "eal_py08074_progress_v1.json",
  gistDescription: "[08074-Python-Exam] 计算机高级程序设计自考学习进度存档",

  // 做题后自动静默上传的防抖延迟（毫秒）
  autoSyncDebounceMs: 2500
};
