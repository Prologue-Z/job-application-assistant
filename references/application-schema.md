# 求职进度数据库 Schema

文件路径：`data/applications.json`

## 完整结构

```json
{
  "applications": [
    {
      "id": "uuid-v4",
      "company": "示例科技有限公司",
      "position": "后端开发工程师",
      "department": "技术部",
      "website": "Boss直聘",
      "website_url": "https://www.zhipin.com/...",
      "application_date": "2026-06-28T15:30:00+08:00",
      "last_updated": "2026-06-28T15:30:00+08:00",
      "status": "applied",
      "profile_version_used": 3,
      "profile_snapshot": {},
      "status_history": [
        {
          "status": "applied",
          "date": "2026-06-28T15:30:00+08:00",
          "note": "通过官网投递"
        }
      ],
      "interviews": [],
      "milestones": [],
      "contact": {
        "hr_name": "",
        "hr_phone": "",
        "hr_email": ""
      },
      "salary_offered": "",
      "notes": "",
      "resume_version": "",
      "tags": []
    }
  ]
}
```

## 字段说明

### 基本信息

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | UUID v4 唯一标识 |
| `company` | string | 公司名称 |
| `position` | string | 应聘岗位 |
| `department` | string | 部门（如已知） |
| `website` | string | 投递渠道名称（Boss直聘、猎聘、官网等） |
| `website_url` | string | 投递页面的 URL |
| `application_date` | string | ISO 8601 投递时间 |
| `last_updated` | string | ISO 8601 最后更新时间 |

### 状态追踪

| 字段 | 类型 | 说明 |
|------|------|------|
| `status` | string | 当前状态 |
| `status_history` | array | 状态变更历史 |
| `interviews` | array | 面试记录 |
| `milestones` | array | 结果里程碑（offer/accepted/rejected/withdrawn） |

### 简历版本

| 字段 | 类型 | 说明 |
|------|------|------|
| `profile_version_used` | int | 投递时使用的个人资料版本号 |
| `profile_snapshot` | object | 投递时的个人资料完整快照 |
| `resume_version` | string | 投递的 PDF 简历版本标识（如有） |

### 其他

| 字段 | 类型 | 说明 |
|------|------|------|
| `contact` | object | HR 联系方式 |
| `salary_offered` | string | 对方给出的薪资范围 |
| `notes` | string | 备注 |
| `tags` | string[] | 标签（如 "紧急", "内推", "猎头联系" 等） |

## 状态定义

| 状态 | 含义 | 说明 |
|------|------|------|
| `applied` | 已投递 | 已提交申请，等待反馈 |
| `assessment` | 测评中 | 在线测评/笔试/性格测试阶段 |
| `interview` | 面试中 | 进入面试流程 |
| `offer` | 已获 Offer | 收到录用通知 |
| `accepted` | 已接受 | 接受 Offer |
| `rejected` | 已拒绝 | 被拒或主动拒绝 |
| `withdrawn` | 已撤回 | 主动放弃申请 |

## 面试记录结构

```json
{
  "round": 1,
  "date": "2024-05-05T10:00:00+08:00",
  "type": "technical",
  "interviewer": "技术负责人",
  "topics": ["项目经历", "算法基础"],
  "notes": "技术面，问了项目细节",
  "result": "passed"
}
```

面试类型：`technical`（技术面）、`hr`（HR面）、`group`（群面）、`manager`（主管面）、`executive`（高管面）、`phone`（电话）、`video`（视频）、`onsite`（现场）

## 测评记录结构

```json
{
  "type": "性格测试",
  "date": "2024-04-02T10:00:00+08:00",
  "status": "passed",
  "result": "72分",
  "notes": "在线完成，限时60分钟"
}
```

测评类型：`性格测试`、`笔试`、`测评`、`行测`、`AI面试`、`其他`
测评状态：`pending`（待完成）、`completed`（已完成待结果）、`passed`（通过）、`failed`（未通过）

## 结果里程碑结构（milestones）

```json
{
  "type": "offer",
  "date": "2024-05-12",
  "note": "已收到正式 offer 邮件"
}
```

类型：`offer`（获得Offer）、`accepted`（接受Offer）、`rejected`（未通过/被拒）、`withdrawn`（撤回申请）

## 状态自动推导（网页端）

网页端不再手动选状态，`status` 由流程节点推导（逻辑在 `data/pipeline.js`）：

1. 终止信号优先：milestones 中的 accepted/rejected/withdrawn、任一测评 `status="failed"`、任一面试 `result="failed"`；状态 = 时间最新的终止信号（failed 节点映射为 rejected）
2. 否则取最新节点：投递→applied、测评→assessment、面试→interview、offer 里程碑→offer
3. 同日平局判定：里程碑 > 面试 > 测评 > 投递

CLI 的 `update-status.js` 仍可直接改状态（不产生节点）；网页仅在节点增删改时重新推导。

## 状态变更记录结构

```json
{
  "status": "interview",
  "date": "2026-07-01T09:00:00+08:00",
  "note": "HR 电话通知进入面试"
}
```
