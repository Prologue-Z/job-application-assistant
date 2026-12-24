#!/usr/bin/env node
/**
 * 记录求职申请
 * 创建个人资料快照并将申请添加到 applications.json
 *
 * 用法:
 *   node scripts/record-application.js --company "公司名" --position "岗位名" --website "网站名" \
 *       [--status "applied|draft"] [--url "URL"] [--department "部门"] [--note "备注"]
 *
 * status:
 *   applied  - 表单已填完并提交（或准备提交）
 *   draft    - 表单已填写但有必填字段缺失，待用户补完
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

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

// 解析命令行参数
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

function generateUUID() {
  return crypto.randomUUID();
}

function now() {
  return new Date().toISOString().replace('Z', '+08:00');
}

function recordApplication() {
  const args = parseArgs();

  if (!args.company || !args.position || !args.website) {
    console.error('缺少必要参数。用法:');
    console.error('  node scripts/record-application.js --company "公司名" --position "岗位名" --website "网站名"');
    process.exit(1);
  }

  // 读取个人资料
  const profilePath = path.join(DATA_DIR, 'profile.json');
  if (!fs.existsSync(profilePath)) {
    console.error('个人资料数据库不存在，请先初始化: node scripts/init-db.js');
    process.exit(1);
  }

  const profile = JSON.parse(fs.readFileSync(profilePath, 'utf-8'));
  const profileVersion = profile.meta.version;

  // 确保该版本已存入 profile-versions/
  const versionsDir = path.join(DATA_DIR, 'profile-versions');
  const versionFile = path.join(versionsDir, 'v' + profileVersion + '.json');
  if (!fs.existsSync(versionFile)) {
    // 首次记录此版本：创建快照（去除 aliases 节省空间）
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
    fs.mkdirSync(versionsDir, { recursive: true });
    fs.writeFileSync(versionFile, JSON.stringify(stripAliases(profile), null, 2), 'utf-8');
    console.log('[OK] 版本快照已保存: ' + versionFile);
  }

  // 读取求职进度
  const applicationsPath = path.join(DATA_DIR, 'applications.json');
  const applications = fs.existsSync(applicationsPath)
    ? JSON.parse(fs.readFileSync(applicationsPath, 'utf-8'))
    : { applications: [] };

  const newApplication = {
    id: generateUUID(),
    company: args.company,
    position: args.position,
    department: args.department || "",
    website: args.website,
    website_url: args.url || "",
    application_date: now(),
    last_updated: now(),
    status: args.status || "applied",
    profile_version_used: profileVersion,
    status_history: [
      {
        status: args.status || "applied",
        date: now(),
        note: args.note || (args.status === 'draft' ? '表单已填写，待用户检查后提交' : '通过官网/招聘平台投递')
      }
    ],
    interviews: [],
    assessments: [],
    milestones: [],
    contact: {
      hr_name: "",
      hr_phone: "",
      hr_email: ""
    },
    salary_offered: "",
    notes: args.note || "",
    resume_version: "",
    tags: args.tags ? args.tags.split(',') : []
  };

  applications.applications.push(newApplication);

  fs.writeFileSync(applicationsPath, JSON.stringify(applications, null, 2), 'utf-8');

  console.log('[OK] 申请记录已保存');
  console.log('  ID:      ' + newApplication.id);
  console.log('  公司:    ' + newApplication.company);
  console.log('  岗位:    ' + newApplication.position);
  console.log('  网站:    ' + newApplication.website);
  console.log('  状态:    ' + newApplication.status);
  console.log('  资料版本: v' + profileVersion);
  console.log('  时间:    ' + newApplication.application_date);
}

recordApplication();
