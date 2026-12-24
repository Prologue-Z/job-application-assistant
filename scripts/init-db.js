#!/usr/bin/env node
/**
 * 初始化求职数据库
 * 创建 profile.json 和 applications.json 的初始模板
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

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

function warnIfDataIsNotIgnored() {
  try {
    const top = spawnSync('git', ['-C', DATA_DIR, 'rev-parse', '--show-toplevel'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    if (top.error || top.status !== 0 || !top.stdout) return;
    const repoRoot = top.stdout.trim();
    const probes = [
      path.join(DATA_DIR, 'profile.json'),
      path.join(DATA_DIR, 'applications.json'),
      path.join(DATA_DIR, 'changelog.json'),
      path.join(DATA_DIR, 'profile-versions', 'v1.json'),
      path.join(repoRoot, '附件', '证件照.jpg'),
      path.join(repoRoot, 'chrome-profile', 'Default', 'Cookies')
    ];
    const missing = probes.filter((probe) => {
      const rel = path.relative(repoRoot, probe);
      return spawnSync('git', ['-C', repoRoot, 'check-ignore', '-q', '--', rel], {
        stdio: 'ignore'
      }).status === 1;
    });
    if (missing.length > 0) {
      console.warn('\n[!] 警告: 以下敏感路径还没有被 .gitignore 忽略:');
      for (const probe of missing) console.warn('    ' + path.relative(repoRoot, probe));
      console.warn('请先把以下内容加入工作区根目录的 .gitignore:');
      console.warn('    /data/\n    /附件/\n    /chrome-profile/\n');
    }
  } catch (e) {
    // git 不可用或 DATA_DIR 不在仓库中：不做阻断，README 仍有明确提醒。
  }
}

const PROFILE_TEMPLATE = {
  meta: {
    version: 0,
    last_updated: null
  },
  basic: {
    name: {value: "", category: "fixed", aliases: ["姓名", "名字", "中文姓名", "Full Name", "Name"]},
    gender: {value: "", category: "fixed", aliases: ["性别", "Gender", "Sex"]},
    birth_date: {value: "", category: "fixed", aliases: ["出生日期", "生日", "Date of Birth", "Birthday"]},
    phone: {value: "", category: "fixed", aliases: ["手机号", "联系电话", "手机号码", "Phone", "Mobile"]},
    email: {value: "", category: "fixed", aliases: ["邮箱", "电子邮箱", "Email", "E-mail"]},
    id_number: {value: "", category: "fixed", aliases: ["身份证号", "身份证号码", "ID Number"]},
    hukou: {value: "", category: "fixed", aliases: ["户籍", "户籍地", "户口", "户口所在地"]},
    current_location: {value: "", category: "semi-fixed", aliases: ["现居地", "所在城市", "Current Location", "居住地"]},
    photo: {value: "", category: "fixed", aliases: ["照片", "证件照", "Photo", "头像"]}
  },
  education: [],
  experience: [],
  projects: [],
  skills: {
    programming_languages: {value: "", category: "fixed", aliases: ["编程语言", "Programming Languages"]},
    frameworks: {value: "", category: "fixed", aliases: ["框架", "开发框架", "Frameworks"]},
    tools: {value: "", category: "fixed", aliases: ["工具", "开发工具", "Tools"]},
    databases: {value: "", category: "fixed", aliases: ["数据库", "Databases"]},
    languages: {value: "", category: "fixed", aliases: ["语言能力", "外语", "Languages"]},
    other: {value: "", category: "fixed", aliases: ["其他技能", "其他", "Other Skills"]}
  },
  publications: [],
  certificates: [],
  self_intro: {
    value: "",
    category: "semi-fixed",
    aliases: ["自我评价", "个人简介", "自我介绍", "Self Introduction", "Personal Summary", "关于我"]
  },
  preferences: {
    preferred_locations: {
      value: "",
      category: "preference",
      aliases: ["意向工作地点", "期望工作地", "Preferred Location", "工作城市"]
    },
    preferred_positions: {
      value: "",
      category: "preference",
      aliases: ["意向岗位", "应聘岗位", "期望职位", "Desired Position", "求职意向"]
    },
    expected_salary: {
      value: "",
      category: "preference",
      aliases: ["期望薪资", "薪资要求", "Expected Salary", "薪资"]
    },
    work_type: {
      value: "",
      category: "preference",
      aliases: ["工作类型", "工作性质", "全职/兼职", "Work Type", "Employment Type"]
    },
    availability: {
      value: "",
      category: "preference",
      aliases: ["到岗时间", "可入职时间", "Availability", "入职时间"]
    }
  },
  custom_fields: {},
  field_aliases: {}
};

const APPLICATIONS_TEMPLATE = {
  applications: []
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function initDB() {
  ensureDir(DATA_DIR);
  warnIfDataIsNotIgnored();

  const profilePath = path.join(DATA_DIR, 'profile.json');
  const applicationsPath = path.join(DATA_DIR, 'applications.json');

  if (!fs.existsSync(profilePath)) {
    fs.writeFileSync(profilePath, JSON.stringify(PROFILE_TEMPLATE, null, 2), 'utf-8');
    console.log('[OK] 创建个人资料数据库: ' + profilePath);
  } else {
    console.log('[SKIP] 个人资料数据库已存在: ' + profilePath);
  }

  if (!fs.existsSync(applicationsPath)) {
    fs.writeFileSync(applicationsPath, JSON.stringify(APPLICATIONS_TEMPLATE, null, 2), 'utf-8');
    console.log('[OK] 创建求职进度数据库: ' + applicationsPath);
  } else {
    console.log('[SKIP] 求职进度数据库已存在: ' + applicationsPath);
  }

  console.log('\n数据库初始化完成！');
  console.log('接下来请运行 skill，我会引导你填写个人资料。');
}

initDB();
