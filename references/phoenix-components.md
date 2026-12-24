# Phoenix/Beisen 组件填写指南

当检测到招聘页面使用 Phoenix/Beisen React 组件库时，**必须遵循本指南**。Phoenix 组件（`phoenix-select`、`phoenix-input`、`phoenix-date-picker`、`phoenix-textarea`）是 React controlled component，状态存在 fiber 中而非 DOM，因此原生 DOM 操作无效。

## 核心原则

1. **禁止使用 `fill` 工具** — Phoenix 不认 DOM value 变更
2. **禁止使用 `el.click()`** — Phoenix 监听完整鼠标事件序列（PointerEvent + MouseEvent），不响应简易 click
3. **所有点击必须用 `realClick()`** — 带坐标的合成鼠标事件序列
4. **文本输入必须更新 `_valueTracker`** — 否则 React re-render 会用内部空 state 覆盖 DOM
5. **填写顺序：先 select/date，最后 text/textarea** — 日期选择器的 UI 交互会触发 React re-render

---

## 一、通用点击：realClick()

对所有 Phoenix 组件的点击操作（打开下拉、选择选项、打开日期面板等），必须在 `evaluate_script` 中使用此函数：

```javascript
function realClick(el) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 };
  el.dispatchEvent(new PointerEvent('pointerdown', { ...opts, pointerId: 1, pointerType: 'mouse' }));
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new PointerEvent('pointerup', { ...opts, pointerId: 1, pointerType: 'mouse' }));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  el.dispatchEvent(new MouseEvent('click', opts));
}
```

每步点击后 `await new Promise(r => setTimeout(r, 400))`，等 React 重渲染。

---

## 二、文本输入：setTextValue()

Phoenix 的 input/textarea 是 React controlled component。用普通方法设值后，React re-render 会用内部空 state 覆盖 DOM，导致文字「填上就消失」。

**不要用 `fill` 工具。** 读取 `scripts/fill-phoenix-text.js` 并在 `evaluate_script` 中使用其中的 `setTextValue` 函数：

```javascript
async function setTextValue(el, value) {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto.prototype, 'value').set;
  nativeSetter.call(el, value);

  // 关键：告诉 React "这个 DOM 值是我们改的，别覆盖"
  if (el._valueTracker) {
    el._valueTracker.setValue(value);
  }

  // 用 InputEvent 而非简化 Event，携带 inputType 和 data
  el.dispatchEvent(new InputEvent('input', {
    bubbles: true, cancelable: true,
    inputType: 'insertText', data: value, composed: true
  }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.focus();
  el.dispatchEvent(new Event('blur', { bubbles: true }));

  await new Promise(r => setTimeout(r, 600));
  return { persisted: el.value === value, value: el.value };
}
```

**调用后检查返回值**：`persisted: false` 表示值被覆盖，检查是否在日期选择器操作前填写了文本（顺序错误）。

---

## 三、日期选择器：fillPhoenixDate()

读取并执行 `scripts/fill-phoenix-date.js` 中的 `fillPhoenixDate` 函数。调用方式：

```javascript
await fillPhoenixDate(inputElement, 2022, 9);      // → 2022-09-01（day 默认 1）
await fillPhoenixDate(inputElement, 2022, 9, 15);   // → 2022-09-15（指定 day）
```

**交互序列（脚本自动处理）**：

1. `realClick(input)` — 打开 picker
2. `realClick(a.phoenix-calendar-year-select)` — 进入年份面板
3. 如目标年份不在当前 decade，翻 decade 页（`a.phoenix-calendar-year-panel-prev-decade-btn`）
4. `realClick(a.phoenix-calendar-year-panel-year)` — 选年份
5. `realClick(a.phoenix-calendar-month-select)` → `realClick(a.phoenix-calendar-month-panel-month)` — 选月份
6. **检测**：选完月份后 picker 若仍开着 → **三层 picker**，继续选日期 `realClick(td[content="1"])`
7. 选完日期后 picker 自动关闭，值持久化

**关键注意事项**：

- 始终选 **last visible** `.phoenix-date-picker`（避免残留 picker 干扰）
- 每轮日期操作前，按几次 Esc 清理可能残留的旧 picker
- 三层 picker **必须选到「日」值才能提交**，只选年月＝没填
- **不要用键盘**（Enter/Tab）操作日期选择器 — Enter 会确认当前月而非目标月
- profile 中日期精度不足时自动补：只有年 → 填 1 月 1 日，只有年月 → 填 1 号
- 选日时 click `<a>` 子元素，不要 click `<td>` 父元素

---

## 四、下拉选择器

1. `realClick(input)` — 弹窗出现
2. 在弹窗中找目标 `<li>` 元素
3. `realClick(li)` — 选项被选中，弹窗关闭

---

## 五、填写顺序

严格按此顺序填写 Phoenix 表单：

1. **先**：下拉选择器（select）
2. **再**：日期选择器（date-picker）
3. **最后**：文本输入和文本域（input/textarea）

日期选择器的多步 UI 交互会触发 React re-render，可能覆盖之前填入的文本值。

---

## 六、验证填写是否生效

```javascript
// Phoenix select/date: 空 = 未生效，检查 realClick 是否正确触发
input.value

// Phoenix text: 不匹配 = 被覆盖，检查 _valueTracker + 填写顺序
el.value === expected
```

---

## 七、常见失败模式速查

| 症状 | 根因 | 正确做法 |
|------|------|----------|
| 日期选完后 input.value 仍是空 | 用了 `fill` 或 `el.click()` | 必须 `realClick()` + CSS 类选择器 |
| 日期选完变成当月值（如 2026-06） | 点了年份后直接按了 Enter | 年份面板→选年→月份面板→选月，不要按键盘 |
| 下拉选择器点了没反应 | Phoenix 不响应简易 click | 用 `realClick()` 带坐标 |
| 文本域填了之后消失了 | React re-render 用内部空 state 覆盖 DOM | 必须更新 `_valueTracker` + 用 `InputEvent` |
| 文本域值只剩最后几个字 | `_valueTracker` 未更新，React 部分覆盖 | `_valueTracker.setValue()` 是关键 |
| 文本域多次填写反复消失 | 日期选择器操作间触发了 React re-render | **文本域最后填**，在所有 picker 操作完成后 |
| 填了多个日期后全报 "no picker" | 残留 picker 累积，选到了旧的 | 选 **last** visible picker，操作前按几次 Esc |
| 日期选完值仍为空（三层 picker） | 只选了年月，三层 picker 必须选到「日」 | 选完月份后 picker 还开着 → 继续选 1 号 |
| 项目描述填完后变短或丢失 | Agent 自行简写原文，或 React re-render 覆盖 | 严禁简写，用原文 `\n` 分段；用 setTextValue 保护值 |
