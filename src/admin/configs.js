// Oddiy bo'limlar (kategoriya, banner, filial) sozlamalari. SimpleCrud shu ro'yxatdan forma yasaydi.
export const categoriesConfig = {
  table: 'categories',
  title: 'Kategoriyalar',
  orderBy: 'id',
  label: (r) => `${r.section === 'kids' ? 'Bolalar uchun' : 'Kattalar uchun'} / ${r.name}`,
  fields: [
    { name: 'name', label: 'Nomi', type: 'text' },
    { name: 'section', label: "Bo'lim", type: 'select', default: 'kids', options: [['kids', 'Bolalar uchun'], ['adults', 'Kattalar uchun']] },
  ],
};

export const branchesConfig = {
  table: 'branches',
  title: 'Filiallar',
  orderBy: 'id',
  label: (r) => `${r.name}: ${r.address}`,
  fields: [
    { name: 'name', label: 'Nomi', type: 'text' },
    { name: 'address', label: 'Manzil', type: 'text' },
    { name: 'phone', label: 'Telefon', type: 'text', optional: true },
    { name: 'working_hours', label: 'Ish vaqti', type: 'text', default: '09:00 - 21:00' },
    { name: 'map_url', label: 'Google Maps havolasi', type: 'text', optional: true },
  ],
};

export const bannersConfig = {
  table: 'banners',
  title: 'Bannerlar (bosh sahifa slayderi)',
  orderBy: 'position',
  hint: "Banner qo'shmasangiz, bosh sahifada standart 3 ta slayd ko'rinadi. Rasm yuklasangiz, u slayd foni bo'ladi.",
  label: (r) => `${r.position}. ${r.title}${r.is_active ? '' : ' (yashirin)'}`,
  fields: [
    { name: 'title', label: 'Sarlavha', type: 'text' },
    { name: 'subtitle', label: 'Qisqa matn', type: 'text', optional: true },
    { name: 'image_url', label: 'Rasm (ixtiyoriy)', type: 'image' },
    { name: 'link', label: 'Havola (masalan /products?sale=1)', type: 'text', optional: true },
    { name: 'bg_color', label: 'Fon rangi', type: 'color', default: '#347f7c' },
    { name: 'position', label: 'Tartib raqami (kichigi birinchi)', type: 'number', default: 0 },
    { name: 'is_active', label: "Ko'rinsin", type: 'checkbox', default: true },
  ],
};
