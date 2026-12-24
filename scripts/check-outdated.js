#!/usr/bin/env node
/**
 * 检查哪些投递需要更新简历
 * 当个人资料更新后，运行此脚本找出使用了旧版本资料的投递
 *
 * 用法:
 *   node scripts/check-outdated.js
 *
 * 输出:
 *   列出所有使用旧版本的投递，以及从该版本到当前版本发生了哪些变化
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

function loadJSON(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function checkOutdated() {
  const profile = loadJSON(path.join(DATA_DIR, 'profile.json'));
  const applications = loadJSON(path.join(DATA_DIR, 'applications.json'));
  const changelog = loadJSON(path.join(DATA_DIR, 'changelog.json'));

  if (!profile || !applications) {
    console.error('数据库文件不存在，请先运行 init-db.js');
    process.exit(1);
  }

  const currentVersion = profile.meta.version;
  const outdated = applications.applications.filter(
    a => a.profile_version_used < currentVersion && ['applied', 'screening', 'interview'].includes(a.status)
  );

  if (outdated.length === 0) {
    console.log('所有投递的简历版本均为最新（v' + currentVersion + '）。');
    return;
  }

  console.log('当前资料版本: v' + currentVersion);
  console.log('以下 ' + outdated.length + ' 个投递使用了旧版本资料，可能需要更新：\n');

  outdated.forEach(app => {
    const oldVer = app.profile_version_used;
    console.log('━━━ ' + app.company + ' — ' + app.position + ' ━━━');
    console.log('  投递版本: v' + oldVer + ' | 状态: ' + app.status);
    console.log('  网站: ' + app.website);

    // 从 changelog 找出从 oldVer+1 到 currentVersion 的所有变化
    if (changelog && changelog.versions) {
      const relevantChanges = changelog.versions.filter(
        v => v.version > oldVer && v.version <= currentVersion
      );

      if (relevantChanges.length > 0) {
        console.log('  资料变化:');
        relevantChanges.forEach(v => {
          console.log('    v' + v.version + ' (' + v.date.substring(0, 10) + '): ' + v.summary);
          v.changes.forEach(c => console.log('      - ' + c));
        });
      }
    }

    console.log('');
  });

  console.log('提示：你可以让我去这些网站更新简历。说「帮我更新简历」即可。');
}

checkOutdated();
