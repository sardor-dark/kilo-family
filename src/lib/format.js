// 85000 -> "85 000"
export const som = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// 1250 -> "1.25 kg", 800 -> "800 g"
export const kg = (g) => {
  const n = Number(g) || 0;
  return n >= 1000 ? `${parseFloat((n / 1000).toFixed(2))} kg` : `${n} g`;
};

// 4 -> "★★★★☆"
export const stars = (n) => {
  const k = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return '★'.repeat(k) + '☆'.repeat(5 - k);
};

export const fmtDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

export const STATUSES = [
  ['new', 'Yangi'],
  ['confirmed', 'Tasdiqlangan'],
  ['delivering', 'Yetkazilmoqda'],
  ['done', 'Bajarildi'],
  ['canceled', 'Bekor qilindi'],
];
export const statusLabel = (code) => (STATUSES.find((s) => s[0] === code) || [code, code])[1];
