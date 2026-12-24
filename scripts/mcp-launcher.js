// chrome-devtools-mcp 启动器：自适应附加/自启浏览器
// 用法：node scripts/mcp-launcher.js
// 逻辑：检测 127.0.0.1:9222 是否有浏览器在监听
//   - 有 → 直接以 --browser-url 模式启动 chrome-devtools-mcp（附加到已运行浏览器）
//   - 无 → 先用 chrome-profile 启动带调试端口的浏览器，就绪后再附加
// 在 agent 的 MCP 配置中作为 command 启动（Claude Code 示例见 README / references/chrome-setup.md）。

const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');

// 环境变量可覆盖：CHROME_PATH（chrome.exe）、CHROME_PROFILE_DIR（用户数据目录）
// 未设置时自动逐级上溯到含 .git 目录的工作区根，取其中的 chrome-profile
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
function resolveProfileDir() {
  if (process.env.CHROME_PROFILE_DIR) return process.env.CHROME_PROFILE_DIR;
  let dir = __dirname;
  for (;;) {
    const gitPath = path.join(dir, '.git');
    if (fs.existsSync(gitPath)) {
      try { if (fs.statSync(gitPath).isDirectory()) return path.join(dir, 'chrome-profile'); } catch (e) {}
    }
    const parent = path.dirname(dir);
    if (parent === dir) return path.join(dir, 'chrome-profile');
    dir = parent;
  }
}
const PROFILE_DIR = resolveProfileDir();
const DEBUG_PORT = 9222;
// 固定到已验证的版本；升级时请同步 README 并重新测试。
const CHROME_DEVTOOLS_MCP_VERSION = '1.17.0';
const MCP_PORT_URL = `http://127.0.0.1:${DEBUG_PORT}`;

function checkPort(port) {
  return new Promise((resolve) => {
    const sock = net.connect({ port, host: '127.0.0.1' });
    sock.on('connect', () => { sock.destroy(); resolve(true); });
    sock.on('error', () => resolve(false));
  });
}

function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const tick = async () => {
      if (await checkPort(port)) return resolve(true);
      if (Date.now() - start > timeoutMs) return resolve(false);
      setTimeout(tick, 500);
    };
    tick();
  });
}

async function main() {
  let browserReady = await checkPort(DEBUG_PORT);

  if (!browserReady) {
    console.error(`[mcp-launcher] 9222 无浏览器，自动启动 Chrome（chrome-profile）...`);
    const chrome = spawn(CHROME_PATH, [
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${PROFILE_DIR}`
    ], { detached: true, stdio: 'ignore' });
    chrome.unref();
    browserReady = await waitForPort(DEBUG_PORT);
    if (!browserReady) {
      console.error('[mcp-launcher] 浏览器启动失败或调试端口未就绪，请手动运行 node scripts/start-browser.js');
    } else {
      console.error('[mcp-launcher] 浏览器已就绪');
    }
  } else {
    console.error('[mcp-launcher] 检测到已运行浏览器，直接附加');
  }

  // 以附加模式启动 chrome-devtools-mcp（stdio 继承，MCP 协议走 stdin/stdout）
  // Windows 下 npx 是 .cmd，需 shell:true 才能 spawn
  // 关闭 usage statistics / CrUX / update checks，避免未披露的网络外发。
  const mcp = spawn('npx', [
    '-y',
    `chrome-devtools-mcp@${CHROME_DEVTOOLS_MCP_VERSION}`,
    `--browser-url=${MCP_PORT_URL}`,
    '--no-usage-statistics',
    '--no-performance-crux'
  ], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1',
      CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1'
    }
  });
  mcp.on('error', (err) => {
    console.error('[mcp-launcher] 启动 chrome-devtools-mcp 失败:', err.message);
    process.exit(1);
  });
  mcp.on('exit', (code) => process.exit(code ?? 0));
}

main().catch((err) => {
  console.error('[mcp-launcher] 异常:', err);
  process.exit(1);
});
