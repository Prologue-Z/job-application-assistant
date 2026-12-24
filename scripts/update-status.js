#!/usr/bin/env node
/**
 * 更新求职申请状态
 *
 * 用法:
 *   node scripts/update-status.js --id <application-id> --status <新状态> [--note "备注"]
 *   node scripts/update-status.js --company "公司名" --status <新状态> [--note "备注"]
 */

const fs = require('fs');
const path = require('path');

function resolveDataDir() {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  let dir = __dirname;
  for (;;) {
    const gitPath = path.join(dir, '.git');
    if (fs.existsSync(gitPath)) {
      try {
        if (fs.statSync(gitPath).isDirectory()) return path.join(dir, 'data');
      } catch (e) {}
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      throw new Error('未定位到工作区根目录(含 .git 目录)，请在工作区内运行或设置 DATA_DIR');
    }
    dir = parent;
  }
}
const DATA_DIR = resolveDataDir();
const APPLICATIONS_PATH = path.join(DATA_DIR, 'applications.json');

const VALID_STATUSES = ['applied', 'assessment', 'interview', 'offer', 'accepted', 'rejected', 'withdrawn'];

function parseArgs() {
  const args = process.argv.slice(2);
  const result = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].replace('--', '');
      const value = args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : 'true';
      result[key] = value;
      if (value !== 'true') i++;
    }
  }
  return result;
}

function now() {
  return new Date().toISOString().replace('Z', '+08:00');
}

function updateStatus() {
  const args = parseArgs();

  if (!args.status || (!args.id && !args.company)) {
    console.error('用法: node scripts/update-status.js --id <id> --status <状态> [--note "备注"]');
    console.error('      node scripts/update-status.js --company <公司名> --status <状态> [--note "备注"]');
    console.error('有效状态: ' + VALID_STATUSES.join(', '));
    process.exit(1);
  }

  if (!VALID_STATUSES.includes(args.status)) {
    console.error('无效状态: ' + args.status);
    console.error('有效状态: ' + VALID_STATUSES.join(', '));
    process.exit(1);
  }

  if (!fs.existsSync(APPLICATIONS_PATH)) {
    console.error('求职进度数据库不存在');
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(APPLICATIONS_PATH, 'utf-8'));

  let target;
  if (args.id) {
    target = data.applications.find(a => a.id === args.id);
    if (!target) {
      console.error('未找到 ID 为 ' + args.id + ' 的申请记录');
      process.exit(1);
    }
  } else if (args.company) {
    // 找到该公司最新的申请记录
    const matches = data.applications.filter(a =>
      a.company.toLowerCase().includes(args.company.toLowerCase())
    );
    if (matches.length === 0) {
      console.error('未找到公司 "' + args.company + '" 的申请记录');
      process.exit(1);
    }
    // 如果有多个，取最新的
    target = matches.sort((a, b) => b.application_date.localeCompare(a.application_date))[0];
  }

  const oldStatus = target.status;
  target.status = args.status;
  target.last_updated = now();

  target.status_history.push({
    status: args.status,
    date: now(),
    note: args.note || ('状态变更: ' + oldStatus + ' -> ' + args.status)
  });

  fs.writeFileSync(APPLICATIONS_PATH, JSON.stringify(data, null, 2), 'utf-8');

  console.log('[OK] 状态已更新');
  console.log('  ' + target.company + ' - ' + target.position);
  console.log('  ' + oldStatus + ' -> ' + target.status);
  if (args.note) console.log('  备注: ' + args.note);
}

updateStatus();
