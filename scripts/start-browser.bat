@echo off
REM 手动启动带调试端口的 Chrome（验证码/手动登录场景使用）
REM 用法：双击运行，只打开空白页。本脚本不接收 URL 参数（避免命令行注入）。
REM 需要指定 URL 时请运行：node "%~dp0start-browser.js" "https://example.com"
REM 启动后浏览器带有 --remote-debugging-port=9222，MCP 可附加；登录态保存在工作区 chrome-profile
REM 环境变量可覆盖：CHROME_PATH（chrome.exe）、CHROME_PROFILE_DIR（用户数据目录）
setlocal

set "PORT=9222"

if not "%CHROME_PATH%"=="" (
  set "CHROME=%CHROME_PATH%"
) else (
  set "CHROME=C:\Program Files\Google\Chrome\Application\chrome.exe"
)

REM 用户数据目录：优先环境变量，否则从脚本位置按常见安装深度上溯查找
if not "%CHROME_PROFILE_DIR%"=="" (
  set "PROFILE=%CHROME_PROFILE_DIR%"
) else (
  set "BASE=%~dp0"
  if exist "%BASE%..\chrome-profile" set "PROFILE=%BASE%..\chrome-profile"
  if not defined PROFILE if exist "%BASE%..\..\..\..\chrome-profile" set "PROFILE=%BASE%..\..\..\..\chrome-profile"
  if not defined PROFILE if exist "%BASE%..\..\..\..\..\chrome-profile" set "PROFILE=%BASE%..\..\..\..\..\chrome-profile"
)

if not defined PROFILE (
  echo [start-browser] 未找到 chrome-profile 目录，请设置 CHROME_PROFILE_DIR 环境变量后再试
  exit /b 1
)

echo [start-browser] 启动 Chrome (port %PORT%, chrome-profile)...
echo 提示：验证码/手动登录请在此窗口完成；完成后保持窗口开启，勿刷新
"%CHROME%" --remote-debugging-port=%PORT% --user-data-dir="%PROFILE%" about:blank
