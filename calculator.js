// Калькулятор втраченої виручки: логіка
'use strict';

// Усе, що може змінитись, зібрано тут
const CONFIG = {
  fields: {
    calls: { min: 50, max: 20000, def: 1000, step: 50, label: 'Дзвінків з клієнтами на місяць' },
    check: { min: 100, max: 200000, def: 5000, step: 100, label: 'Середній чек, {cur}' },
    conv: { min: 1, max: 80, def: 15, step: 1, label: 'Конверсія дзвінка в продаж, %', percent: true },
    loss: { min: 5, max: 50, def: 20, step: 1, label: 'Угод, зірваних помилками менеджера, %', percent: true },
  },
  currencies: { uah: 'грн', usd: '$', eur: '€' },
  defaultCurrency: 'uah',
  maxValue: 1e9, // захист від надто великих чисел
  months: 12,
  animationMs: 400,
  million: 'млн',
  how: 'Як рахуємо: {calls} дзвінків × {noSale}% без продажу × {loss}% через помилки × {check}',
  texts: {
    eyebrow: 'Калькулятор втрат',
    titleStart: 'Скільки грошей ви',
    titleAccent: 'втрачаєте',
    titleEnd: 'на дзвінках?',
    lead: 'Введіть чотири цифри свого відділу продажів. Розрахунок займає 30 секунд і нікуди не надсилається.',
    hint: 'Середнє за ринком — 15–25%. Змініть, якщо знаєте своє.',
    currency: 'Валюта',
    monthly: 'Ви втрачаєте щомісяця',
    yearly: 'За рік',
    deals: 'Зірваних угод / міс',
    cta: 'Отримати демо на своїх дзвінках →',
    note: 'Покажемо, на яких саме дзвінках ви втрачаєте. 2 тижні пілоту безкоштовно.',
    chart: 'Куди йдуть ваші дзвінки',
    copy: 'Скопіювати посилання на розрахунок',
  },
  legend: { sales: 'Продажі', other: 'Звичайні відмови', lost: 'Зірвані помилками' },
  copied: 'Посилання скопійовано',
  copyFailed: 'Скопіюйте вручну: ',
  en: {
    labels: { calls: 'Client calls per month', check: 'Average deal value, {cur}', conv: 'Call-to-sale conversion, %', loss: 'Deals lost to manager mistakes, %' },
    currencies: { uah: 'UAH', usd: '$', eur: '€' },
    million: 'M',
    how: 'How we count: {calls} calls × {noSale}% without a sale × {loss}% due to mistakes × {check}',
    texts: {
      eyebrow: 'Loss calculator', titleStart: 'How much money are you', titleAccent: 'losing', titleEnd: 'on calls?',
      lead: 'Enter four numbers about your sales team. It takes 30 seconds and nothing is sent anywhere.',
      hint: 'Market average is 15–25%. Change it if you know yours.',
      currency: 'Currency', monthly: 'You lose every month', yearly: 'Per year', deals: 'Lost deals / month',
      cta: 'Get a demo on your calls →',
      note: 'We will show exactly which calls cost you money. 2-week pilot for free.',
      chart: 'Where your calls go', copy: 'Copy link to this calculation',
    },
    legend: { sales: 'Sales', other: 'Ordinary refusals', lost: 'Lost to mistakes' },
    copied: 'Link copied',
    copyFailed: 'Copy it manually: ',
  },
};

const track = (name) => console.log('track:', name);
const $ = (id) => document.getElementById(id);
let lang = 'uk';
let numberFormat;
let shortFormat;
// Тексти поточної мови
const t = () => (lang === 'en' ? CONFIG.en : CONFIG);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const values = {};
let currency = CONFIG.defaultCurrency;
let shown = { month: 0, year: 0, lost: 0 };
let frame = 0;
let changeTracked = false;

// Порожнє, літери чи мінус перетворюються на безпечне число
function parse(raw, field) {
  const number = Number(String(raw).replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.min(number, field.percent ? 100 : CONFIG.maxValue);
}

function money(amount) {
  const sign = t().currencies[currency];
  if (Math.round(amount) >= 1e6) return `${shortFormat.format(amount / 1e6)} ${t().million} ${sign}`;
  return `${numberFormat.format(amount)} ${sign}`;
}

function calculate() {
  const lost = values.calls * (1 - values.conv / 100) * (values.loss / 100);
  const month = lost * values.check;
  return { lost, month, year: month * CONFIG.months };
}

function paint(result) {
  shown = result;
  $('month').textContent = money(result.month);
  $('year').textContent = money(result.year);
  $('lost').textContent = numberFormat.format(result.lost);
}

function render(animate) {
  const target = calculate();
  drawChart();
  $('how').textContent = t().how
    .replace('{calls}', numberFormat.format(values.calls))
    .replace('{noSale}', shortFormat.format(100 - values.conv))
    .replace('{loss}', shortFormat.format(values.loss))
    .replace('{check}', money(values.check));

  cancelAnimationFrame(frame);
  if (!animate || reducedMotion.matches) return paint(target);

  const from = { ...shown };
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(Math.max((now - start) / CONFIG.animationMs, 0), 1);
    const eased = 1 - (1 - progress) ** 3;
    const step = {};
    for (const key in target) step[key] = from[key] + (target[key] - from[key]) * eased;
    paint(step);
    if (progress < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

function drawChart() {
  const sales = values.calls * (values.conv / 100);
  const { lost } = calculate();
  const parts = { sales, other: Math.max(values.calls - sales - lost, 0), lost };
  for (const [key, count] of Object.entries(parts)) {
    const share = values.calls ? (count / values.calls) * 100 : 0;
    $(`bar-${key}`).style.width = `${share}%`;
    $(`leg-${key}`).textContent = `${t().legend[key]}: ${numberFormat.format(count)} (${shortFormat.format(share)}%)`;
  }
}

function setLanguage(next) {
  lang = next;
  const locale = lang === 'en' ? 'en-US' : 'uk-UA';
  numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  shortFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-text]').forEach((node) => { node.textContent = t().texts[node.dataset.text]; });
  document.querySelectorAll('[data-lang]').forEach((button) => { button.setAttribute('aria-pressed', button.dataset.lang === lang); });
  document.querySelectorAll('[name="cur"]').forEach((radio) => { radio.nextElementSibling.textContent = t().currencies[radio.value]; });
  for (const key in values) $(key).value = formatInput(values[key]);
  $('copy-status').textContent = '';
  updateLabels();
}

// У полі вводу без роздільників тисяч англійською, щоб кома не читалась як дріб
function formatInput(value) {
  return lang === 'en' ? String(value) : shortFormat.format(value);
}

const shareQuery = () => `?${new URLSearchParams({ ...values, cur: currency, lang })}`;

async function copyLink() {
  const url = new URL(shareQuery(), location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    $('copy-status').textContent = t().copied;
  } catch {
    $('copy-status').textContent = t().copyFailed + url;
  }
}

function syncSlider(key) {
  const slider = $(`${key}-range`);
  const { min, max } = CONFIG.fields[key];
  slider.value = values[key]; // браузер сам обмежує крайніми положеннями
  slider.style.setProperty('--fill', `${((slider.value - min) / (max - min)) * 100}%`);
}

function updateLabels() {
  for (const [key, field] of Object.entries(CONFIG.fields)) {
    const text = (lang === 'en' ? CONFIG.en.labels[key] : field.label).replace('{cur}', t().currencies[currency]);
    document.querySelectorAll(`[data-label="${key}"]`).forEach((node) => { node.textContent = text; });
  }
}

function onChange() {
  if (!changeTracked) { track('calc_change'); changeTracked = true; }
  try { history.replaceState(null, '', `${shareQuery()}${location.hash}`); } catch { /* у прев'ю адреса може бути недоступна */ }
  render(true);
}

function init() {
  const params = new URLSearchParams(location.search);
  if (Object.hasOwn(CONFIG.currencies, params.get('cur'))) currency = params.get('cur');

  for (const [key, field] of Object.entries(CONFIG.fields)) {
    const input = $(key);
    const slider = $(`${key}-range`);
    Object.assign(slider, { min: field.min, max: field.max, step: field.step });
    values[key] = params.has(key) ? parse(params.get(key), field) : field.def;
    syncSlider(key);

    input.addEventListener('input', () => {
      values[key] = parse(input.value, field);
      syncSlider(key);
      onChange();
    });
    input.addEventListener('blur', () => { input.value = formatInput(values[key]); });
    slider.addEventListener('input', () => {
      values[key] = Number(slider.value);
      input.value = formatInput(values[key]);
      syncSlider(key);
      onChange();
    });
  }

  document.querySelectorAll('[name="cur"]').forEach((radio) => {
    radio.checked = radio.value === currency;
    radio.addEventListener('change', () => { currency = radio.value; updateLabels(); onChange(); });
  });
  document.querySelector('[data-demo-open]').addEventListener('click', () => track('calc_demo_click'));

  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => { setLanguage(button.dataset.lang); onChange(); });
  });
  $('copy').addEventListener('click', copyLink);

  setLanguage(params.get('lang') === 'en' ? 'en' : 'uk');
  render(false);
}

init();
