# 个人资料数据库 Schema

文件路径：`data/profile.json`

## 完整结构

```json
{
  "meta": {
    "version": 1,
    "last_updated": "2026-06-28T12:00:00+08:00"
  },
  "basic": {
    "name": {"value": "", "category": "fixed", "aliases": ["姓名", "名字", "中文姓名", "Full Name", "Name"]},
    "gender": {"value": "", "category": "fixed", "aliases": ["性别", "Gender", "Sex"]},
    "birth_date": {"value": "", "category": "fixed", "aliases": ["出生日期", "生日", "Date of Birth", "Birthday"]},
    "phone": {"value": "", "category": "fixed", "aliases": ["手机号", "联系电话", "手机号码", "Phone", "Mobile"]},
    "email": {"value": "", "category": "fixed", "aliases": ["邮箱", "电子邮箱", "Email", "E-mail"]},
    "id_number": {"value": "", "category": "fixed", "aliases": ["身份证号", "身份证号码", "ID Number"]},
    "hukou": {"value": "", "category": "fixed", "aliases": ["户籍", "户籍地", "户口", "户口所在地"]},
    "current_location": {"value": "", "category": "semi-fixed", "aliases": ["现居地", "所在城市", "Current Location", "居住地"]},
    "photo": {"value": "", "category": "fixed", "aliases": ["照片", "证件照", "Photo", "头像"]}
  },
  "education": [
    {
      "school": {"value": "", "aliases": ["学校", "毕业院校", "School", "University"]},
      "degree": {"value": "", "aliases": ["学历", "学位", "Degree", "Education Level"]},
      "major": {"value": "", "aliases": ["专业", "所学专业", "Major", "Specialty"]},
      "start_date": {"value": "", "aliases": ["入学时间", "开始时间", "Start Date"]},
      "end_date": {"value": "", "aliases": ["毕业时间", "结束时间", "End Date", "Graduation Date"]},
      "gpa": {"value": "", "aliases": ["GPA", "平均绩点", "成绩"]},
      "advisor": {"value": "", "aliases": ["导师", "指导老师", "Advisor"]},
      "category": "fixed"
    }
  ],
  "experience": [
    {
      "company": {"value": "", "aliases": ["公司", "工作单位", "Company", "Employer"]},
      "position": {"value": "", "aliases": ["职位", "岗位", "Position", "Title"]},
      "department": {"value": "", "aliases": ["部门", "所在部门", "Department"]},
      "start_date": {"value": "", "aliases": ["入职时间", "开始时间", "Start Date"]},
      "end_date": {"value": "", "aliases": ["离职时间", "结束时间", "End Date"]},
      "description": {"value": "", "aliases": ["工作内容", "工作描述", "主要职责", "Description", "Responsibilities"]},
      "category": "fixed"
    }
  ],
  "projects": [
    {
      "name": {"value": "", "aliases": ["项目名称", "项目名", "Project Name"]},
      "role": {"value": "", "aliases": ["担任角色", "角色", "Role"]},
      "start_date": {"value": "", "aliases": ["开始时间"]},
      "end_date": {"value": "", "aliases": ["结束时间"]},
      "description": {"value": "", "aliases": ["项目描述", "项目简介", "Description"]},
      "achievements": {"value": "", "aliases": ["项目成果", "主要成就", "Achievements"]},
      "category": "fixed"
    }
  ],
  "skills": {
    "programming_languages": {"value": "", "category": "fixed", "aliases": ["编程语言", "Programming Languages"]},
    "frameworks": {"value": "", "category": "fixed", "aliases": ["框架", "开发框架", "Frameworks"]},
    "tools": {"value": "", "category": "fixed", "aliases": ["工具", "开发工具", "Tools"]},
    "databases": {"value": "", "category": "fixed", "aliases": ["数据库", "Databases"]},
    "languages": {"value": "", "category": "fixed", "aliases": ["语言能力", "外语", "Languages"]},
    "other": {"value": "", "category": "fixed", "aliases": ["其他技能", "其他", "Other Skills"]}
  },
  "publications": [
    {
      "title": {"value": "", "aliases": ["论文标题", "论文名称", "Title"]},
      "journal": {"value": "", "aliases": ["期刊/会议", "发表刊物", "Journal/Conference"]},
      "date": {"value": "", "aliases": ["发表时间", "Date"]},
      "authors": {"value": "", "aliases": ["作者", "Authors"]},
      "doi": {"value": "", "aliases": ["DOI"]},
      "category": "fixed"
    }
  ],
  "certificates": [
    {
      "name": {"value": "", "aliases": ["证书名称", "证书", "Certificate"]},
      "issuer": {"value": "", "aliases": ["颁发机构", "发证单位", "Issuer"]},
      "date": {"value": "", "aliases": ["获得时间", "发证时间", "Date"]},
      "category": "fixed"
    }
  ],
  "self_intro": {
    "value": "",
    "category": "semi-fixed",
    "aliases": ["自我评价", "个人简介", "自我介绍", "Self Introduction", "Personal Summary", "关于我"]
  },
  "preferences": {
    "preferred_locations": {
      "value": "",
      "category": "preference",
      "aliases": ["意向工作地点", "期望工作地", "Preferred Location", "工作城市"]
    },
    "preferred_positions": {
      "value": "",
      "category": "preference",
      "aliases": ["意向岗位", "应聘岗位", "期望职位", "Desired Position", "求职意向"]
    },
    "expected_salary": {
      "value": "",
      "category": "preference",
      "aliases": ["期望薪资", "薪资要求", "Expected Salary", "薪资"]
    },
    "work_type": {
      "value": "",
      "category": "preference",
      "aliases": ["工作类型", "工作性质", "全职/兼职", "Work Type", "Employment Type"]
    },
    "availability": {
      "value": "",
      "category": "preference",
      "aliases": ["到岗时间", "可入职时间", "Availability", "入职时间"]
    }
  },
  "custom_fields": {},
  "field_aliases": {}
}
```

## 字段结构说明

每个字段是一个对象，包含以下属性：

| 属性 | 类型 | 必需 | 说明 |
|------|------|------|------|
| `value` | string | 是 | 字段的值 |
| `category` | string | 是 | 填写策略分类：`fixed`, `semi-fixed`, `preference`, `contextual` |
| `aliases` | string[] | 是 | 该字段在不同网站上可能的标签名（中英文） |

## 分类策略

- **fixed**：客观事实，所有网站填一样的值。如姓名、出生日期。
- **semi-fixed**：基本固定但可能因网站而异（字数限制、格式要求等）。如自我评价。
- **preference**：个性化偏好，默认值仅供参考，每次填写可调整。如意向地点、期望薪资。
- **contextual**：高度依赖具体岗位/公司，每次需要用户重新输入。如求职信。

## field_aliases 全局映射表

当遇到新网站的字段标签时，将 label → 字段路径 的映射记录到全局 `field_aliases` 中：

```json
{
  "中文姓名": "basic.name",
  "Full Name": "basic.name",
  "毕业院校": "education[0].school",
  "期望城市": "preferences.preferred_locations"
}
```

这样下次遇到相同 label 时直接匹配，无需用户重复确认。
