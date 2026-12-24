#!/usr/bin/env node
/**
 * 手动启动带调试端口的 Chrome（验证码/手动登录场景）
 * 用法: node scripts/start-browser.js [URL]
 *
 * URL 只接受 http/https；通过 argv 数组传给 Chrome，不经过 shell。
 * 环境变量可覆盖：CHROME_PATH、CHROME_PROFILE_DIR。
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const DEBUG_PORT = 9222;
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

function resolveProfileDir() {
  if (process.env.CHROME_PROFILE_DIR) return process.env.CHROME_PROFILE_DIR;
  let dir = __dirname;
  for (;;) {
    const gitPath = path.join(dir, '.git');
    if (fs.existsSync(gitPath)) {
      try {
        if (fs.statSync(gitPath).isDirectory()) return path.join(dir, 'chrome-profile');
      } catch (e) {}
    }
    const parent = path.dirname(dir);
    if (parent === dir) return path.join(dir, 'chrome-profile');
    dir = parent;
  }
}

function normalizeUrl(raw) {
  if (!raw) return 'about:blank';
  let url;
  try {
    url = new URL(raw);
  } catch (e) {
    throw new Error('URL 格式无效');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('只允许 http/https URL');
  }
  return url.toString();
}

function main() {
  let url;
  try {
    url = normalizeUrl(process.argv[2]);
  } catch (err) {
    console.error('[start-browser] ' + err.message);
    process.exit(1);
  }

  const profileDir = resolveProfileDir();
  try {
    fs.mkdirSync(profileDir, { recursive: true });
  } catch (err) {
    console.error('[start-browser] 无法创建 chrome-profile 目录: ' + err.message);
    process.exit(1);
  }

  console.error(`[start-browser] 启动 Chrome (port ${DEBUG_PORT}, chrome-profile: ${profileDir})...`);
  console.error('提示：验证码/手动登录请在此窗口完成；完成后保持窗口开启，勿刷新');

  const chrome = spawn(CHROME_PATH, [
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${profileDir}`,
    url
  ], { stdio: 'inherit' });

  chrome.on('error', (err) => {
    console.error('[start-browser] 启动 Chrome 失败: ' + err.message);
    process.exit(1);
  });
  chrome.on('exit', (code) => process.exit(code ?? 0));
}

if (require.main === module) main();

module.exports = { normalizeUrl, resolveProfileDir };
