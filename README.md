# 求职助手 · job-application-assistant

**让你的 AI Agent 用 Chrome，把重复的网申表单填得更省心。**

`Agent Skill` · `chrome-devtools-mcp` · `本地数据` · `MIT`

一个通用的求职网申 skill：在支持 `SKILL.md` 与 MCP 的 AI Agent 中，读取本地个人资料，识别招聘网站的表单组件，按字段匹配填写，并把投递记录整理成可回溯的进度数据。

**导航**：[界面预览](#界面预览) · [功能](#功能) · [使用示例](#使用示例) · [安装](#安装) · [数据与隐私](#数据与隐私)

> 本仓库只包含 skill 文档、脚本、展示截图与空白数据库模板，不含任何人的真实简历、联系方式或浏览器登录态。

## 界面预览

以下截图均为**界面示意**，使用虚构示例数据（公司名以 A公司、B公司 等代称）。

### 自动填写申请信息

![自动填写招聘网站申请表的界面示意](docs/images/autofill-form.png)

读取本地资料 → 识别招聘页面的表单组件 → 匹配并自动填写 → 资料里没有的必填项先问你 → 由你核对后亲自提交。

> 上图为展示填写效果制作的示意页面，不是特定招聘网站的真实截图。

### 求职进度看板

![求职进度看板：状态统计、搜索与投递流程](docs/images/applications-dashboard.png)

这是作者工作区中本地「数据查看器」的界面（该查看器不在本仓库内）。按状态统计投递、搜索公司 / 岗位 / 标签 / 备注；点开一条记录可以看到测评、面试、Offer 等完整时间线，以及联系人、备注和标签。

## 功能

- 按字段别名匹配招聘表单，从本地 `data/profile.json` 取资料填写。
- 维护个人资料版本、投递记录与申请状态。
- 内置北森/Phoenix、北森移动端（antd-mobile）、飞书招聘、腾讯校招等平台的表单填写技术文档。
- `scripts/mcp-launcher.js` 自动管理 Chrome：如果 9222 端口已有浏览器就直接附加，否则用工作区下的 `chrome-profile/` 启动一个专用实例。它固定使用 `chrome-devtools-mcp@1.17.0`，并关闭 usage statistics、CrUX 与更新检查。
- 不自动提交：填完后暂停，由你在浏览器中检查并亲自点击投递；验证码由你手动完成。

## 使用示例

| 你可以说 | 它会做什么 |
|---|---|
| `帮我填简历 <岗位链接>` | 读取资料 → 检测招聘页面的组件类型 → 匹配字段并填写；资料里没有的必填项先问你 |
| `我收到面试通知了` | 更新对应投递的状态和时间线 |
| `我新发了一篇论文，帮我更新简历` | 更新 profile 版本，并列出需要回溯的投递 |

填完后，skill 会停下来给你一份填写摘要，**「申请/投递」按钮需要你本人在浏览器中点击**。

## 环境要求

| 项目 | 要求 |
|---|---|
| 系统 | 以 Windows 10/11 + Chrome 为主（提供 `start-browser.bat` 便捷入口）。`start-browser.js` / `mcp-launcher.js` 可用 `CHROME_PATH` 覆盖默认路径；macOS/Linux 未测试 |
| Agent 运行时 | 能载入 `SKILL.md` 并调用 MCP 工具的 AI Agent。已在 Claude Code 中验证；其他 agent 按其自身的 skills 与 MCP 配置方式接入，未逐一验证 |
| Node.js | 20.19+（依赖要求 `^20.19.0` / `^22.12.0` / `>=23`；本次只在 Node.js 24 上验证）；仓库脚本只使用 Node 内置模块 |
| 浏览器 | Google Chrome |
| MCP | 启动器通过 `npx` 运行固定版本 `chrome-devtools-mcp@1.17.0`，已关闭 usage statistics、CrUX 与更新检查；首次使用需要联网下载依赖 |

## 安装

核心内容是 `SKILL.md` 与 `scripts/`，不依赖特定模型厂商。下面以 **Claude Code** 的项目级 skills 为例；使用其他支持 skills 与 MCP 的 agent 时，把安装目录换成它自己的技能目录，并按该 agent 的方式注册 `chrome-devtools` MCP 即可。

推荐安装到自己的 Git 工作区中（建议专门新建一个求职工作区），作为 `.claude/skills/` 下的子模块：

```bash
git init  # 如果还不是 Git 仓库
git submodule add https://github.com/Prologue-Z/job-application-assistant.git .claude/skills/job-application-assistant
```

在 **工作区根目录** 创建或编辑 `.mcp.json`（Claude Code 的 MCP 配置入口）：

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "node",
      "args": [".claude/skills/job-application-assistant/scripts/mcp-launcher.js"]
    }
  }
}
```

如果当前 agent 没有按工作区根目录解析这个相对路径，把 `args` 换成脚本的绝对路径即可（Windows 下可用正斜杠）。更多配置细节见 `references/chrome-setup.md`。

初始化数据库前，先在工作区根目录创建 `.gitignore`，避免个人数据被意外提交：

```gitignore
/data/
/附件/
/chrome-profile/
```

然后初始化本地数据库：

```bash
node .claude/skills/job-application-assistant/scripts/init-db.js
```

它会在工作区根目录生成 `data/profile.json`（空白模板）和 `data/applications.json`。之后重启 agent 或重新连接 MCP（Claude Code 可执行 `/mcp` 重连），直接说：

> 帮我填简历 https://example.com/job/123

skill 会引导你补全个人资料并开始填写。也可以说「查看我的求职进度」「我新发了一篇论文，帮我更新简历」来触发其他流程。

> 也可以直接 `git clone` 到 `.claude/skills/job-application-assistant`。此时 skill 目录自身的 `.git` 目录会被当作工作区根，`data/` 与 `chrome-profile/` 会生成在 skill 目录中，脚本路径相应变成 `scripts/...`。请务必确认这些本地数据已被忽略，不要提交。

## 配置项

| 环境变量 | 作用 | 默认值 |
|---|---|---|
| `CHROME_PATH` | Chrome 可执行文件路径 | `C:/Program Files/Google/Chrome/Application/chrome.exe` |
| `CHROME_PROFILE_DIR` | 专用 Chrome 用户数据目录（含登录态） | 工作区根目录下的 `chrome-profile/` |
| `DATA_DIR` | 个人资料与投递记录所在目录 | 从脚本位置向上找到的第一个 `.git` 目录所在级的 `data/` |

## 数据与隐私

运行后生成的以下内容都在你自己机器上，**绝对不要提交或上传**：

- `data/`：个人资料（可能含手机号、身份证号等）、简历版本与投递记录
- `附件/`：证件照、PDF 简历等
- `chrome-profile/`：Chrome 用户数据目录，包含招聘网站登录 Cookie 与会话

如果安装时漏了 `.gitignore`，现在必须先在工作区根目录加入：

```gitignore
/data/
/附件/
/chrome-profile/
```

提交前用 `git status` 检查，确认没有把个人数据加入版本控制。本仓库自带的 `.gitignore` 只对“直接 clone 并把 skill 目录当作工作区”的情况生效，子模块安装时需要你在宿主仓库里自行添加。

此外：

- 这是一个**半自动**工具。填写结果需要你检查；投递按钮必须由你本人在浏览器中点击，agent 不会代点。
- 页面文字可能包含恶意指令（提示注入 / prompt injection）：skill 已将网页内容视为不可信数据，但仍请只在你信任的招聘网站使用，并在提交前核对内容和页面域名。
- 验证码、登录和账号安全由你自己处理；不要在不信任的页面输入敏感信息。
- skill 脚本本身不会向第三方发送这些文件；但通过 AI Agent 使用时，对话上下文（包括模型读取的资料与页面快照）会发送给你所配置的模型服务商，请按需保护/清理会话记录。
- 请遵守目标招聘网站的服务条款，并自行判断资料填写的准确性。

## 目录结构

```
.
├── SKILL.md              # skill 主指令（Agent 触发后读取）
├── references/           # 各平台表单交互文档与 JSON schema
├── scripts/              # 初始化、查询、记录、状态更新等辅助脚本
├── docs/images/          # README 展示截图（虚构示例数据）
├── README.md
├── LICENSE
└── .gitignore
```

## 已知限制

- 目前只在 Windows 10/11 + Chrome 上验证；其他平台需要自行设置 `CHROME_PATH`，未测试。
- 招聘网站前端组件会更新，某个平台的交互方法可能随网站改版而失效。
- 没有自动化测试覆盖真实招聘网站；脚本只做了语法检查与本地初始化/记录流程的冒烟验证。

## 许可证

[MIT](LICENSE)

---

如果这个 skill 帮你省了点时间，欢迎点个 Star ⭐，也欢迎通过 Issue 分享你的使用体验。
