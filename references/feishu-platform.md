# 飞书招聘平台填写指南

飞书招聘系统（`*.jobs.feishu.cn`）使用自研组件库，基于 React + Formily。检测关键词：`throne-biz-`、`ud__`（UD 组件）、`atsx-`、`saas-career`。

## 检测方法

```javascript
() => {
  const html = document.documentElement.innerHTML;
  return {
    isFeishu: html.includes('throne-biz-') || html.includes('saas-career') || html.includes('ud__'),
    detectedFramework: html.includes('throne-biz-') ? '飞书/Feishu (UD组件)' :
                       html.includes('saas-career') ? '飞书/Feishu (UD组件)' : null
  };
}
```

## 组件分类与填写方法

### 文本输入（`ud__native-input` / textarea）

**可靠方法**：`evaluate_script` 原生 setter + input/change 事件，值会持久化到服务器。

```javascript
function setReactValue(el, value) {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
```

### 日期范围选择器（`throne-biz-date-range-picker`）

**fill 工具不可靠！** DOM 值可以写入，但 React 组件内部 state **不更新**，保存时会被覆盖为旧值。唯一可靠方式：

1. **通过 Picker UI 交互**：点击输入框 → 弹出年月选择器 → 用 prev/next 按钮导航年份 → 点击月份 → 点击「保存」
2. **删除后重新添加**：如果 picker 曾被点开过导致 React state 锁定旧值，删除该条目后重新添加，新条目的 state 是干净的，fill 就能生效
3. **避免在 Picker 打开时 fill**：fill 只在 Picker 未打开时对干净 state 有效

Picker UI 结构：年份显示（如 "2024年"） + 3 个按钮（prev/??/next） + 12 个月份按钮 + 「取消」「保存」

### 年份选择器（`YYYY` placeholder）

同日期范围选择器，fill 不生效。需通过 Picker UI 交互。

### 下拉选择器（`ud__select` / combobox）

**可靠方法**：点击打开 → uid 点击选项 → 值持久化。`fill` 工具也能写入 DOM 但同样可能被 React state 覆盖，建议用 UI 交互。

### 城市多选（`atsx-select`）

多选标签组件，点击打开下拉面板 → 选中/取消选项。fill 不适用。

## 表单架构

飞书招聘的简历表单是**「我的简历」页**（`/resume/view` → `/resume/edit`），所有志愿岗位共享同一份简历数据。修改简历后所有已投递志愿同步更新。

### 简历自动解析

上传 PDF 简历后系统自动解析填充表单字段。解析结果通常：
- **正确**：姓名、手机、邮箱、教育经历（学校/学历/专业/起止时间）
- **不可靠**：项目经历（条目合并/混乱）、获奖（名称碎片化/年份错误）、自我评价（可能截断）
- **不解析**：语言能力、意向城市等偏好类字段

**建议策略**：接受 PDF 上传 + 基本信息和教育经历的自动解析，手写重填项目经历和获奖。

## 填写策略

### 核心原则：fill → 立即保存 → 验证

对于文本类字段，用 `evaluate_script` 批量填写后立即点击「保存」（不提前打开任何 Picker），然后到 view 页验证结果。Picker 类字段需要单独处理（UI 交互或删除重添加）。

### 已知陷阱

| 问题 | 原因 | 解决 |
|------|------|------|
| fill 的日期值保存后消失 | React 组件 state 未更新 | 用 Picker UI 交互或删除后重新添加 |
| Picker「取消」导致页面跳转到 view | Picker 的取消事件冒泡触发路由 | 不要点取消，点「保存」关闭 Picker |
| Picker 在 Portal 中，DOM 无法找到 | Portal 独立渲染到 body 外 | 用 uid 交互而非 DOM 选择器 |
| 语言/熟练度下拉 fill 后回退 | 同日期 Picker，React state 不认 fill | 用 UI 交互选择 |

### apply 页（`/resume/<id>/apply`）专属坑

apply 页是**一次性投递表单，不自动保存**——浏览器崩溃（`Target crashed`）后刷新表单全空，需重新上传 PDF 解析并全部重填。填完务必尽快交用户本人确认并点击提交（agent 不得代点）。

### 起止时间选择器（`atsx-date-picker-period-month`）

apply 页的项目/教育起止时间用的是双列滚动面板（非 throne-biz 组件）：

1. **点击 begin/end 标签打开面板**：合成 click 时灵时不灵（begin 比 end 可靠），失败时用 mcp click 工具点 snapshot uid
2. 面板结构：年份列（2134→1900，含「至今」选项）+ 月份列（01-12），打开后**用 mcp click 工具点年份 uid → 点月份 uid**，选完自动关闭
3. 月份 uid 易错位（点 09 落成 10）——点完必须用 `data-cy="project[N].periodInputEnd"` 验证 textContent，错位就重开重选
4. 结束日期面板打开后年份列表会出现「至今」（插在 2027 与 2026 之间），如需"至今"可直接点

### 删除条目按钮（`.formOperate-removeBtn`）

- 合成事件必须派发到**内部 `<i>` 图标元素**（派发到外层 DIV 不生效），完整序列：pointerdown → mousedown → pointerup → mouseup → click
- 删除后索引**不压缩**（删 award[0] 后剩 award[1] 起），删除循环用 `document.querySelector('[data-cy^="award["][data-cy$=".titleInput"]')` 取第一条，而非固定 award[0]
- 连续删除（9 次循环）曾触发浏览器崩溃，改为每次 2-3 条分批删更稳
- 删除/添加按钮点击前先 `scrollIntoView({block:'center'})` 再取 rect
