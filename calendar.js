(function () {
  let currentStyle = 'new'; // 'new' (Новоюліанський) або 'old' (Юліанський)

  function getOrthodoxEaster(year) {
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    // Переведення юліанської дати Пасхи у григоріанський календар (+13 днів для XX-XXI ст.)
    const easter = new Date(year, month - 1, day);
    easter.setDate(easter.getDate() + 13);
    easter.setHours(0, 0, 0, 0);
    return easter;
  }

  function getLiturgicalInfo(baseDate, style) {
    const date = new Date(baseDate);
    date.setHours(0, 0, 0, 0);

    // Для юліанського стилю церк. календар відстає на 13 днів від цивільного
    const litDate = new Date(date);
    if (style === 'old') {
      litDate.setDate(litDate.getDate() - 13);
    }

    const m = litDate.getMonth() + 1;
    const d = litDate.getDate();
    const dow = date.getDay(); // 0 = Неділя, 3 = Середа, 5 = П'ятниця

    const year = date.getFullYear();
    let easter = getOrthodoxEaster(year);
    if (date < easter) {
      easter = getOrthodoxEaster(year - 1);
    }

    const diffDays = Math.floor((date - easter) / 86400000);
    // Розрахунок гласу (1-й глас починається з Антипасхи / Фоминої неділі, diffDays = 7)
    let glasText = '';
    if (diffDays >= 0 && diffDays < 7) {
      glasText = 'Світла седмиця (співи Пасхи)';
    } else {
      const weeksSinceAntipascha = Math.floor((diffDays - 7) / 7);
      const glas = ((weeksSinceAntipascha % 8) + 8) % 8 + 1;
      glasText = `Глас ${glas}-й`;
    }

    // Перевірка на Літургію свт. Василія Великого (10 разів на рік)
    const nextEaster = getOrthodoxEaster(date >= getOrthodoxEaster(year) ? year + 1 : year);
    const daysToNextEaster = Math.floor((nextEaster - date) / 86400000);

    let serviceHint = 'Літургія свт. Івана Золотоустого';
    let postHint = (dow === 3 || dow === 5) ? 'Пісний день (середа / п’ятниця)' : 'Звичайний день';

    // Великий піст (48 днів до Пасхи)
    if (daysToNextEaster > 0 && daysToNextEaster <= 48) {
      postHint = 'Великий піст';
      if (dow === 0) {
        if (daysToNextEaster === 7) {
          serviceHint = 'Літургія свт. Івана Золотоустого (Вербна неділя)';
        } else {
          serviceHint = 'Літургія свт. Василія Великого (Неділя Великого посту)';
        }
      } else if (dow === 6) {
        serviceHint = 'Літургія свт. Івана Золотоустого (Батьківська субота)';
      } else if (daysToNextEaster === 3) {
        serviceHint = 'Літургія свт. Василія Великого (Великий четвер)';
      } else if (daysToNextEaster === 1) {
        serviceHint = 'Літургія свт. Василія Великого (Велика субота)';
      } else if (daysToNextEaster === 2) {
        serviceHint = 'Літургія не звершується (Велика п’ятниця)';
      } else if (dow === 3 || dow === 5) {
        serviceHint = 'Літургія Ранішосвячених Дарів';
      } else {
        serviceHint = 'Будній день Великого посту (повна Літургія не звершується)';
      }
    }

    // Непорушні дні Літургії Василія Великого та свята за церковним календарем (litDate)
    if ((m === 1 && d === 1) || (m === 1 && d === 5) || (m === 12 && d === 24)) {
      serviceHint = 'Літургія свт. Василія Великого';
    }
    if (m === 12 && d === 25) serviceHint = 'Різдво Христове • Літургія свт. Івана Золотоустого';
    if (m === 1 && d === 6) serviceHint = 'Богоявлення (Хрещення Господнє) • Літургія свт. Івана Золотоустого';

    // Різдвяний піст (15 листопада — 24 грудня за церковним стилем)
    if ((m === 11 && d >= 15) || (m === 12 && d <= 24)) {
      postHint = 'Різдвяний (Пилипів) піст';
    }
    // Успенський піст (1 — 14 серпня за церковним стилем)
    if (m === 8 && d >= 1 && d <= 14) {
      postHint = 'Успенський піст';
    }

    const monthsGen = [
      'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
      'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
    ];
    const litDateStr = `${d} ${monthsGen[m - 1]}`;

    return {
      glasText,
      serviceHint,
      postHint,
      litDateStr
    };
  }

  function updateCalendarCard() {
    const today = new Date();
    const info = getLiturgicalInfo(today, currentStyle);

    // Шукаємо картку календаря поруч із заголовком дати
    const allElements = document.querySelectorAll('p, div, span');
    let targetEl = null;
    for (const el of allElements) {
      if (el.children.length === 0 && (el.textContent.includes('Завантаження календаря') || el.dataset.litCal === '1')) {
        targetEl = el;
        break;
      }
    }

    if (targetEl) {
      targetEl.dataset.litCal = '1';
      const styleLabel = currentStyle === 'new' ? 'Новоюліанський' : `Юліанський (${info.litDateStr} за ст. ст.)`;
      targetEl.innerHTML = `
        <div style="margin-top:4px; line-height:1.45;">
          <div><strong>${info.glasText}</strong> • ${info.postHint}</div>
          <div style="color:#8b1e24; font-weight:500; margin-top:2px;">${info.serviceHint}</div>
          <div style="font-size:0.85em; opacity:0.75; margin-top:2px;">Стиль: ${styleLabel}</div>
        </div>
      `;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateCalendarCard();

    // Прив'язка до кнопок перемикання «Новоюліанський» / «Юліанський»
    const buttons = document.querySelectorAll('button');
    buttons.forEach((btn) => {
      const txt = btn.textContent.trim();
      if (txt.includes('Новоюліанський')) {
        btn.addEventListener('click', () => {
          currentStyle = 'new';
          updateCalendarCard();
        });
      } else if (txt.includes('Юліанський')) {
        btn.addEventListener('click', () => {
          currentStyle = 'old';
          updateCalendarCard();
        });
      }
    });
  });
})();
