#!/usr/bin/env node
/**
 * 更新个人资料版本
 * 修改 profile.json 后运行此脚本，自动归档旧版本并更新 changelog
 *
 * 用法:
 *   node scripts/update-profile.js --summary "修正论文日期，删除拟投稿论文" [--changes "change1" --changes "change2"]
 *
 * 脚本会:
 *   1. 将当前版本保存到 data/profile-versions/vN.json
 *   2. 递增 meta.version
 *   3. 更新 meta.last_updated
 *   4. 将变更记录追加到 data/changelog.json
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
const PROFILE_PATH = path.join(DATA_DIR, 'profile.json');
const VERSIONS_DIR = path.join(DATA_DIR, 'profile-versions');
const CHANGELOG_PATH = path.join(DATA_DIR, 'changelog.json');

function parseArgs() {
  const args = process.argv.slice(2);
  const result = { changes: [] };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--summary' && args[i + 1]) {
      result.summary = args[++i];
    } else if (args[i] === '--changes' && args[i + 1]) {
      result.changes.push(args[++i]);
    } else if (args[i].startsWith('--')) {
      const key = args[i].replace('--', '');
      result[key] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : 'true';
    }
  }
  return result;
}

function now() {
  return new Date().toISOString().replace('Z', '+08:00');
}

function stripAliases(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripAliases);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'aliases') continue;
    out[k] = stripAliases(v);
  }
  return out;
}

function updateProfile() {
  const args = parseArgs();

  if (!fs.existsSync(PROFILE_PATH)) {
    console.error('profile.json 不存在');
    process.exit(1);
  }

  const profile = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf-8'));
  const oldVersion = profile.meta.version;
  const newVersion = oldVersion + 1;

  // 1. 保存旧版本快照
  fs.mkdirSync(VERSIONS_DIR, { recursive: true });
  const oldSnapshot = stripAliases(JSON.parse(JSON.stringify(profile)));
  fs.writeFileSync(
    path.join(VERSIONS_DIR, 'v' + oldVersion + '.json'),
    JSON.stringify(oldSnapshot, null, 2),
    'utf-8'
  );

  // 2. 更新版本号
  profile.meta.version = newVersion;
  profile.meta.last_updated = now();
  fs.writeFileSync(PROFILE_PATH, JSON.stringify(profile, null, 2), 'utf-8');

  // 3. 更新 changelog
  const changelog = fs.existsSync(CHANGELOG_PATH)
    ? JSON.parse(fs.readFileSync(CHANGELOG_PATH, 'utf-8'))
    : { versions: [] };

  changelog.versions.push({
    version: newVersion,
    date: now(),
    summary: args.summary || '(未提供变更摘要)',
    changes: args.changes.length > 0 ? args.changes : ['(未记录具体变更)']
  });

  fs.writeFileSync(CHANGELOG_PATH, JSON.stringify(changelog, null, 2), 'utf-8');

  console.log('[OK] 个人资料已更新');
  console.log('  v' + oldVersion + ' → v' + newVersion);
  console.log('  旧版本快照: data/profile-versions/v' + oldVersion + '.json');
  console.log('  变更摘要: ' + (args.summary || '(无)'));
  if (args.changes.length > 0) {
    args.changes.forEach((c, i) => console.log('    ' + (i + 1) + '. ' + c));
  }
}

updateProfile();
