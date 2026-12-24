#!/usr/bin/env node
/**
 * 根据字段标签搜索个人资料中的匹配字段
 * 用于在填写表单时快速找到对应数据
 *
 * 用法:
 *   node scripts/search-profile.js --label "姓名"
 *   node scripts/search-profile.js --label "Full Name"
 *   node scripts/search-profile.js --label "期望城市" --show-all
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

function parseArgs() {
  const args = process.argv.slice(2);
  const result = { showAll: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--label' && args[i + 1]) {
      result.label = args[++i];
    } else if (args[i] === '--show-all') {
      result.showAll = true;
    } else if (args[i] === '--category') {
      result.category = args[++i];
    }
  }
  return result;
}

function matchLabel(fieldObj, searchLabel) {
  if (!fieldObj || !fieldObj.aliases) return false;
  const lower = searchLabel.toLowerCase();
  return fieldObj.aliases.some(a => {
    const aliasLower = a.toLowerCase();
    return aliasLower.includes(lower) || lower.includes(aliasLower);
  });
}

function flattenProfile(profile, prefix = '') {
  const results = [];

  for (const [key, value] of Object.entries(profile)) {
    if (key === 'meta' || key === 'field_aliases') continue;

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if ('value' in value && 'aliases' in value) {
        results.push({
          path: prefix + key,
          ...value
        });
      } else if (key === 'custom_fields') {
        for (const [ckey, cval] of Object.entries(value)) {
          results.push({
            path: prefix + 'custom_fields.' + ckey,
            ...cval
          });
        }
      } else {
        // nested object like skills or preferences
        for (const [skey, sval] of Object.entries(value)) {
          if (sval && typeof sval === 'object' && 'value' in sval && 'aliases' in sval) {
            results.push({
              path: prefix + key + '.' + skey,
              ...sval
            });
          }
        }
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, idx) => {
        const itemPrefix = prefix + key + '[' + idx + '].';
        for (const [ikey, ival] of Object.entries(item)) {
          if (ival && typeof ival === 'object' && 'value' in ival && 'aliases' in ival) {
            results.push({
              path: itemPrefix + ikey,
              ...ival
            });
          } else if (ikey === 'category') {
            // skip, handled by parent
          }
        }
      });
    }
  }

  return results;
}

function searchProfile() {
  const args = parseArgs();

  if (!fs.existsSync(PROFILE_PATH)) {
    console.error('个人资料数据库不存在，请先初始化: node scripts/init-db.js');
    process.exit(1);
  }

  const profile = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf-8'));
  const allFields = flattenProfile(profile);

  // 先检查全局 field_aliases
  if (args.label && profile.field_aliases && profile.field_aliases[args.label]) {
    const fieldPath = profile.field_aliases[args.label];
    console.log('[全局别名匹配] ' + args.label + ' -> ' + fieldPath);
  }

  if (args.label) {
    const matched = allFields.filter(f => matchLabel(f, args.label));
    if (matched.length === 0) {
      console.log('[未匹配] 没有找到与 "' + args.label + '" 匹配的字段');
      process.exit(0);
    }

    matched.forEach(m => {
      console.log(JSON.stringify({
        path: m.path,
        value: m.value || '(空)',
        category: m.category,
        label: args.label
      }, null, 2));
    });
  } else if (args.showAll) {
    const filtered = args.category
      ? allFields.filter(f => f.category === args.category)
      : allFields;

    filtered.forEach(m => {
      console.log(m.path + ' [' + m.category + '] = "' + m.value + '"');
      console.log('  aliases: ' + (m.aliases || []).join(', '));
    });
  } else {
    console.log('用法: node scripts/search-profile.js --label <字段标签>');
    console.log('      node scripts/search-profile.js --show-all [--category <分类>]');
  }
}

searchProfile();
