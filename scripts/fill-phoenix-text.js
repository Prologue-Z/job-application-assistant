/**
 * Phoenix 文本输入填充 —— Beisen/Phoenix React 组件库
 *
 * 问题：Phoenix 的 input/textarea 是 React controlled component。
 *   用 nativeSetter 设 DOM value + dispatchEvent('input') 后，
 *   React re-render 可能用内部空 state 覆盖 DOM，导致填入的文字消失。
 *
 * 解决：
 *   1. 通过 _valueTracker 告诉 React 当前 DOM 值已变更，防止覆盖
 *   2. 使用完整的 InputEvent（不是简化的 Event('input')）
 *   3. 操作后延迟验证值是否持久
 *
 * 用法（在 evaluate_script 中复制此代码并调用）：
 *   await setTextValue(element, '要填的文字');
 *   返回值 { persisted: boolean, value: string }
 */

const wait = ms => new Promise(r => setTimeout(r, ms));

/**
 * 安全地设置 Phoenix 文本输入的值（防止 React 覆盖）
 * @param {HTMLInputElement|HTMLTextAreaElement} el
 * @param {string} value
 * @returns {Promise<{persisted: boolean, value: string}>}
 */
async function setTextValue(el, value) {
  if (!el || el.disabled) return { persisted: false, value: '', error: 'invalid element' };

  // Step 1: 用原生 setter 设值（绕过 React 的 value 拦截）
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
  const nativeSetter = Object.getOwnPropertyDescriptor(proto.prototype, 'value').set;
  nativeSetter.call(el, value);

  // Step 2: 更新 React 的 _valueTracker（关键！）
  //   React 用 _valueTracker 跟踪 DOM 值。如果不更新它，React re-render 时
  //   会发现 "DOM 值变了"（相对于 tracker 记录的旧值），然后用 state 中的空值覆盖。
  if (el._valueTracker) {
    el._valueTracker.setValue(value);
  }

  // Step 3: 触发完整的事件序列
  //   InputEvent（不是简化的 Event）携带 inputType/data 等信息
  el.dispatchEvent(new InputEvent('input', {
    bubbles: true,
    cancelable: true,
    inputType: 'insertText',
    data: value,
    composed: true,
  }));
  el.dispatchEvent(new Event('change', { bubbles: true }));

  // Step 4: 聚焦后失焦，触发 React onChange
  el.focus();
  el.dispatchEvent(new FocusEvent('focus', { bubbles: true }));
  el.dispatchEvent(new FocusEvent('blur', { bubbles: true }));

  // Step 5: 等待并验证
  await wait(600);

  const persisted = el.value === value;
  return {
    persisted,
    value: el.value,
    expected: value,
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { setTextValue };
}
