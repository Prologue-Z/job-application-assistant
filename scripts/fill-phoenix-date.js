/**
 * Phoenix 日期选择器填充 —— Beisen/Phoenix React 组件库
 *
 * 关键发现：
 *   Phoenix React 组件不响应 el.click()，必须使用完整的鼠标事件序列
 *   （pointerdown → mousedown → pointerup → mouseup → click），
 *   并携带坐标信息（clientX/clientY）。
 *
 * Phoenix 日历 DOM 结构：
 *   月份日历: a.phoenix-calendar-year-select → a.phoenix-calendar-month-select
 *   日日历:   phoenix-calendar (非 month-calendar)，包含日期 <td> 单元格
 *   年份面板: a.phoenix-calendar-year-panel-year (每个年份一个 <a>)
 *   年代导航: a.phoenix-calendar-year-panel-prev-decade-btn
 *             a.phoenix-calendar-year-panel-next-decade-btn
 *   月份面板: a.phoenix-calendar-month-panel-month (每个月份一个 <a>)
 *
 * 日期自适应：
 *   - 只有年份（如论文 2022） → 默认填 2022-01-01
 *   - 有年月无日 → 默认填该月 1 号
 *   - 三层 picker（年月日）必须选到「日」才能提交，否则值不会持久
 *
 * 用法（在 evaluate_script 中复制此代码）：
 *   fillPhoenixDate(inputElement, year, month, day)
 *   如果 day 省略或为 null，默认填 1 号
 */

/**
 * 模拟真实鼠标点击 —— Phoenix React 组件需要完整事件序列
 */
function realClick(el) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 };

  el.dispatchEvent(new PointerEvent('pointerdown', { ...opts, pointerId: 1, pointerType: 'mouse' }));
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new PointerEvent('pointerup', { ...opts, pointerId: 1, pointerType: 'mouse' }));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  el.dispatchEvent(new MouseEvent('click', opts));
}

/**
 * 获取最后一个可见的 Phoenix date picker（最新打开的）
 */
function getLastPicker() {
  const list = document.querySelectorAll('.phoenix-date-picker');
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].offsetParent !== null) return list[i];
  }
  return null;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

/**
 * 填充一个 Phoenix 日期选择器
 * @param {HTMLInputElement} input - phoenix-select__input 元素
 * @param {number} year - 目标年份
 * @param {number} month - 目标月份 (1-12)
 * @param {number} [day] - 目标日期 (1-31)，可选。默认 1。
 *                         如果 picker 是二层（月选择器），day 参数被忽略。
 *                         如果 picker 是三层（日选择器），必须选 day 才能提交值。
 * @returns {Promise<{success: boolean, year: number, month: number, day?: number, value?: string, error?: string}>}
 */
async function fillPhoenixDate(input, year, month, day) {
  if (day === undefined || day === null) day = 1;

  const monthStr = String(month).padStart(2, '0');
  const dayStr = String(day).padStart(2, '0');
  const expectedValue = year + '-' + monthStr;

  // 已填则跳过（宽松匹配：已有相同年月）
  if (input.value && input.value.includes(expectedValue)) {
    return { success: true, year, month, day, skipped: true, value: input.value };
  }

  if (input.disabled) {
    return { success: false, year, month, day, error: 'input disabled' };
  }

  // Step 1: 打开 picker
  realClick(input);
  await wait(500);

  let p = getLastPicker();
  if (!p) return { success: false, year, month, day, error: 'no picker after click' };

  // ====== 检测 picker 类型 ======
  // 二层（月选择器）: .phoenix-calendar-month-calendar
  // 三层（日选择器）: .phoenix-calendar（非 month-calendar）
  const isMonthPicker = !!p.querySelector('.phoenix-calendar-month-calendar');
  const isDayPicker = !isMonthPicker && !!p.querySelector('.phoenix-calendar');

  // Step 2: 点击年份选择器，进入年份面板
  const yearBtn = p.querySelector('a.phoenix-calendar-year-select');
  if (!yearBtn) return { success: false, year, month, day, error: 'no year-select' };
  realClick(yearBtn);
  await wait(350);

  // Step 3: 年代导航（如需要）
  p = getLastPicker();
  if (!p) return { success: false, year, month, day, error: 'no picker after year click' };

  const decadeEl = p.querySelector('a.phoenix-calendar-year-panel-decade-select');
  if (decadeEl) {
    const curDecadeStart = parseInt(decadeEl.textContent.trim().match(/^\d{4}/)[0]);
    const targetDecadeStart = Math.floor(year / 10) * 10;

    if (curDecadeStart !== targetDecadeStart) {
      const isPrev = targetDecadeStart < curDecadeStart;
      const decadeBtn = isPrev
        ? p.querySelector('a.phoenix-calendar-year-panel-prev-decade-btn')
        : p.querySelector('a.phoenix-calendar-year-panel-next-decade-btn');

      if (decadeBtn) {
        const clicks = Math.abs(targetDecadeStart - curDecadeStart) / 10;
        for (let c = 0; c < clicks; c++) {
          realClick(decadeBtn);
          await wait(250);
        }
        p = getLastPicker();
        if (!p) return { success: false, year, month, day, error: 'no picker after decade nav' };
      }
    }
  }

  // Step 4: 选择目标年份
  let yearFound = false;
  for (const a of p.querySelectorAll('a.phoenix-calendar-year-panel-year')) {
    if (a.textContent.trim() === String(year)) {
      realClick(a);
      yearFound = true;
      break;
    }
  }
  if (!yearFound) return { success: false, year, month, day, error: 'year ' + year + ' not found' };
  await wait(350);

  // Step 5: 打开月份面板并选择
  p = getLastPicker();
  if (!p) return { success: false, year, month, day, error: 'no picker after year select' };

  const monthBtn = p.querySelector('a.phoenix-calendar-month-select');
  if (!monthBtn) return { success: false, year, month, day, error: 'no month-select' };
  realClick(monthBtn);
  await wait(350);

  p = getLastPicker();
  if (!p) return { success: false, year, month, day, error: 'no picker after month click' };

  let monthFound = false;
  for (const a of p.querySelectorAll('a.phoenix-calendar-month-panel-month')) {
    if (a.textContent.trim() === String(month) + '月') {
      realClick(a);
      monthFound = true;
      break;
    }
  }
  if (!monthFound) return { success: false, year, month, day, error: 'month ' + month + ' not found' };
  await wait(350);

  // Step 6: 如果是三层（日）选择器，还需要选日期
  // 月选择器在选完月份后自动关闭；日选择器会进一步展示日期网格
  p = getLastPicker();
  if (p) {
    // Picker 还在 → 说明是三层选择器，需要选日
    const dayCalendar = p.querySelector('.phoenix-calendar:not(.phoenix-calendar-month-calendar)');
    const dayTable = p.querySelector('table');

    if (dayCalendar || dayTable) {
      // 找日期单元格——当前月份的日期（非灰色/disabled 的）
      const dayCells = p.querySelectorAll('td[class*="date"]:not([class*="disabled"]):not([class*="last"]):not([class*="next"]), td:not([class*="disabled"]):not([class*="last"]):not([class*="next"]) div[class*="date"]');

      // 如果上面的选择器没找到，尝试更宽泛的查找：任何内容为数字 1-31 且可点击的 td
      let dayEl = null;
      if (dayCells.length > 0) {
        for (const cell of dayCells) {
          const t = cell.textContent.trim();
          if (t === String(day) || parseInt(t) === day) {
            dayEl = cell;
            break;
          }
        }
      }

      if (!dayEl) {
        // 兜底：遍历所有 td，找内容为 day 的
        for (const td of p.querySelectorAll('td')) {
          if (td.textContent.trim() === String(day) && !td.className.includes('disabled')) {
            dayEl = td;
            break;
          }
        }
      }

      if (dayEl) {
        realClick(dayEl);
        await wait(300);
      } else {
        return { success: false, year, month, day, error: 'day ' + day + ' not found in calendar' };
      }
    }
  }

  // 验证
  await wait(200);
  return { success: true, year, month, day, value: input.value, pickerType: isDayPicker ? 'day' : 'month' };
}

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { fillPhoenixDate, realClick, getLastPicker };
}
