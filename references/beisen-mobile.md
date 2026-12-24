# 北森移动端（wecruit.hotjob.cn / antd-mobile）组件操作指南

北森招聘的**移动端简历页**（`wecruit.hotjob.cn/.../mc/...`）使用 **antd-mobile v2（rmc-picker）** 框架，与桌面版 Phoenix、VUX 都不同。检测特征：CSS 类名含 `am-list-item`、`am-picker`、`my-list-item`、`resumer-common`。

> 注意：初次进入职位详情页 `detectFramework` 可能返回 "Native HTML"（详情页确实是原生），**真正的表单在点击「我要投递」→ 登录 → 进入 `deliver/resumerDetail` 后才出现**，届时才是 antd-mobile。检测要在简历填写页做。

---

## 一、页面结构

- **审阅页** `deliver/resumerDetail`：整份简历的总览，按 section 分块（个人基本信息、求职意向、教育经历、项目&竞赛经历、语言能力、家庭背景……）。每个 section 头部可点击进入独立**编辑页**。
- **编辑页** `deliver/operationResumer?...&tempId=N&type=edit|create`：单个 section 的表单。填完点「保存」→ 自动回到审阅页。
- section 是否完整：头部有 `.incomplete-icon`（「不完整」）表示还有必填项未填。
- 必填字段标记：字段 `.header-title` 内含 `<span class="iconfont icon-bitian">`。用它判断必填：
  ```javascript
  it.querySelector('.icon-bitian') !== null
  ```

### 打开某个 section 编辑页
```javascript
const t = [...document.querySelectorAll('.txt-title')].find(t => t.textContent.trim() === '教育经历');
t.closest('.am-list-item').click();   // 单记录 section
```

### 多记录 section（教育经历 / 项目&竞赛经历 / 家庭背景等）
- **新增一条**：点 section 头部的 `.add-btn`
  ```javascript
  section.querySelector('.add-btn').click();   // → operationResumer?type=create
  ```
- **编辑已有条目**：点该条目的标题行 `.experience-right-title`
  ```javascript
  const entry = [...section.querySelectorAll('.resumer-work-experience-item')].find(e => e.textContent.includes('智能质检'));
  entry.querySelector('.experience-right-title').click();
  ```

---

## 二、三个可复用助手函数

```javascript
// 1) 文本/文本域：React 受控组件，必须用原生 setter + input/change 事件
function setInput(el, value) {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new Event('input',  { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}
const byPh = (ph) => [...document.querySelectorAll('input, textarea')].find(i => (i.placeholder||'').includes(ph));

// 2) 下拉选择（am-picker 弹层：取消/确定 + radio 列表）
async function selectDropdown(fieldName, optionText) {
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const it = [...document.querySelectorAll('.my-list-item')].find(i => i.querySelector('.header-title')?.textContent.trim() === fieldName);
  (it.querySelector('.am-list-item') || it).click();          // 打开弹层
  await wait(450);
  const popup = document.querySelector('.mc-select-popup, .am-picker-popup, .am-modal-popup');
  const opt = [...popup.querySelectorAll('*')].find(el => el.children.length === 0 && el.textContent.trim() === optionText);
  opt.click();                                                // 选项（叶子节点，按文本精确匹配）
  await wait(250);
  [...popup.querySelectorAll('*')].find(el => el.children.length === 0 && el.textContent.trim() === '确定').click();
  await wait(500);
}

// 3) 日期滚轮 —— 关键：用 React fiber 直设，不要跟惯性较劲（见第三节）
async function setDate(fieldName, target /* JS Date */) {
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const it = [...document.querySelectorAll('.my-list-item')].find(i => i.querySelector('.header-title')?.textContent.trim() === fieldName);
  (it.querySelector('.am-list-item') || it).click();
  await wait(550);
  const col = document.querySelectorAll('.am-picker-col')[0];
  const key = Object.keys(col).find(k => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
  let n = col[key], dp = null, popup = null;
  for (let i = 0; i < 28 && n; i++) {
    const inst = n.stateNode;
    if (inst && inst.state) {
      if (inst.state.date && typeof inst.state.date.getFullYear === 'function' && !dp) dp = inst;      // rmc-date-picker 内核（驱动滚轮显示）
      if (inst.state.pickerValue !== undefined && !popup) popup = inst;                                 // 弹层外壳（点“确定”时提交的值）
    }
    n = n.return;
  }
  if (popup) popup.setState({ pickerValue: target });   // ← 提交值来源，必须设
  if (dp)    dp.setState({ date: target });             // ← 让滚轮显示同步
  await wait(400);
  document.querySelector('.am-picker-popup-header-right').click();   // “确定”
  await wait(500);
}
```

---

## 三、日期滚轮（核心难点）

antd-mobile 的日期是 `.am-picker`（年/月/日三列 `.am-picker-col`），滚轮内容靠 `transform: translate3d(0, Ypx, 0)` 定位，每项 34px。

**为什么不能用点击 / 拖拽：**
- 滚轮项**不可点击**（`click` 会把值弹回内部 state）。
- TouchEvent 拖拽有**惯性（约 1.5×）**：想动 6 项可能动 9 项；而幅度太小（<~34px）又**不足以触发 scroll 手势**，滚轮纹丝不动。反复微调会卡死或来回震荡。

**正确做法 —— React fiber 直设**（见上方 `setDate`）：
1. 从 `.am-picker-col` 拿 `__reactFiber$` 向上遍历，找两个组件实例：
   - **rmc-date-picker 内核**：`state.date` 是 Date → 驱动滚轮显示。
   - **弹层外壳**：`state.pickerValue` 是 Date → **点「确定」时真正提交的值**。
2. 两个都 `setState` 到目标 Date（**只设 dp.date 不够**，提交时会用外壳的 pickerValue，导致填错年份）。
3. 点 `.am-picker-popup-header-right`（确定）。

> 只有年份的日期按 skill 规则补 `-01-01`；竞赛/单点事件可把开始=结束设同一天。

---

## 四、其他字段类型

### 学校 / 专业（autocomplete）
点字段行 → 出现 `请输入学校/专业` 输入框 → `setInput` 或 `fill` 输入 → 点「使用"XXX"作为我的学校」建议项确认（有时下拉列出多个候选，选精确项）。值通常输入后即持久化。

### 级联地区（现居住地 / 期望工作地）
弹层里逐级点：先点省（如「河南省」叶子）→ 出现市列表 → 点市（「郑州市」的 radio 或叶子）→ 点「确定」。直辖市（北京/天津…）点后直接出「天津市」一项。

### 依赖字段（选了才出现）
某些选择会**动态展开新必填项**，选完要重新 take_snapshot：
- 证件类型 = 身份证 → 出现「证件号码」
- 学历 = 硕士研究生/博士研究生 → 出现「导师姓名」「职称」
- 是否接受调剂 = 是 → 出现「调剂岗位」「期望工作地点」

---

## 五、致命坑（务必记住）

| 坑 | 现象 | 解决 |
|----|------|------|
| **确认声明勾选框刷新后掉勾** | 「保存」点了没反应、不跳转 | 保存前**务必检查** `input[type=checkbox].checked`，没勾就点 `.am-checkbox` 勾上再保存 |
| 日期滚轮惯性/不提交 | 填错年份或纹丝不动 | 用 fiber `setDate`，别用点击/拖拽 |
| dp.date 设了但提交错 | 滚轮显示对、结果错 | 必须同时设**外壳** `pickerValue` |
| 浏览器崩溃（about:blank / Target crashed） | 连续大量 JS 操作后偶发 | 每条保存后**回审阅页核对条目数**；崩溃则重开表单重填该条 |
| 选项点击「did not become interactive」 | MCP click 工具对弹层内元素超时 | 改用 `evaluate_script` 派发 `.click()` |
| 长文本 `\n` 分段 | profile 里的 `\n` | `setInput` 原样写入，textarea 自然分行；**严禁简化长描述** |

---

## 六、整体填写节奏（配合 SKILL 步骤 3-4 的"先梳理后填"）

1. 进入审阅页，`evaluate_script` 列出所有 section 及 `incomplete` 状态、多记录 section 的条目。
2. 逐个进 section 编辑页，`take_snapshot` + 查 `.icon-bitian` 列出必填字段。
3. 把字段分三类：**能从 profile 匹配** / **preference 给默认待确认** / **全新未知**。
4. 对"未知"字段用 **agent 的提问工具（如 AskUserQuestion）批量询问**（身高体重、婚恋、家庭成员、成绩绩点等），拿到后再统一填。
5. 每个 section：先文本域 `setInput` → 下拉 `selectDropdown` → 日期 `setDate` → 勾选声明 → 「保存」→ 回审阅页核对。
6. 全部完成后按 SKILL 步骤 7 记录投递；**成绩单等文件上传交给用户手动完成**，不自动提交表单。
