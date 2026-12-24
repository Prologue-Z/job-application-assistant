# Chrome DevTools MCP 配置指南

## 为什么用专用 Chrome 配置

- 登录态与日常浏览器隔离，不影响个人使用
- 缓存、Cookie 专用于求职网站，加快填写速度
- 可单独配置代理（如需要）
- 关闭后不影响主浏览器

## 配置步骤

### 1. 在 Claude Code 中添加 MCP Server

编辑项目根目录 `.mcp.json`（Claude Code 实际加载它；`.claude/mcp.json` 已废弃勿再创建），将 chrome-devtools 指向本技能内置的启动器：

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "node",
      "args": [
        "<工作区>/.claude/skills/job-application-assistant/scripts/mcp-launcher.js"
      ]
    }
  }
}
```

启动器行为自适应：9222 端口已有浏览器则直接附加，否则用工作区根 `chrome-profile/` 自动启动带调试端口的 Chrome。可用环境变量 `CHROME_PATH` / `CHROME_PROFILE_DIR` 覆盖默认路径（启动器内逐级上溯定位工作区根）。

旧方式（`npx chrome-devtools-mcp --userDataDir=...`）也可用，但无 9222 自适应与手动浏览器接管能力，不推荐。

### 2. 启动并首次登录

1. 启动 Claude Code（MCP server 会自动启动专用 Chrome）
2. 使用此 skill 打开需要填写的招聘网站
3. 在专用 Chrome 窗口中手动登录各招聘网站
4. 登录态会自动保存到 `chrome-profile/` 目录

### 3. 主要招聘网站

常见的国内招聘网站：

| 网站 | 域名 | 备注 |
|------|------|------|
| Boss直聘 | zhipin.com | 需手机验证码登录 |
| 猎聘 | liepin.com | |
| 前程无忧 | 51job.com | |
| 智联招聘 | zhaopin.com | |
| 拉勾 | lagou.com | |
| 脉脉 | maimai.cn | |
| 各公司官网 | - | 如 join.qq.com, job.alibaba.com 等 |

### 4. 故障排查

**Chrome 无法启动**：
- 检查 Chrome 是否已安装
- 尝试使用 `--channel=beta` 或 `--channel=canary`

**页面加载异常**：
- 检查网络连接
- 可能需要代理，使用 `--proxyServer` 参数

**MCP 连接失败**：
- 确保 chrome-devtools-mcp 已安装：`npm install -g chrome-devtools-mcp`
- 检查端口是否冲突
