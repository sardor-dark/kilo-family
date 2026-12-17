// Narx formulasi: og'irlik (kg) x 1 kg narxi, 100 so'mgacha yaxlitlanadi, so'ng chegirma.
// Bu hisob supabase/schema.sql dagi variant_price() funksiyasi bilan bir xil.
export const round100 = (n) => Math.floor((Math.trunc(n) + 50) / 100) * 100;

export function variantBase(p, v) {
  return p.pricing_type === 'weight' ? round100((Number(v.weight_grams) * Number(p.price_per_kg)) / 1000) : Number(p.price);
}

export function variantFinal(p, v) {
  const price = Math.floor((variantBase(p, v) * (100 - Number(p.discount_percent || 0))) / 100);
  return p.pricing_type === 'weight' ? round100(price) : price;
}

const variantsOf = (p) => p.variants || [];

export function productBase(p) {
  if (p.pricing_type === 'weight') {
    const prices = variantsOf(p).map((v) => variantBase(p, v));
    return prices.length ? Math.min(...prices) : 0;
  }
  return Number(p.price);
}

export function productFinal(p) {
  if (p.pricing_type === 'weight') {
    const prices = variantsOf(p).map((v) => variantFinal(p, v));
    return prices.length ? Math.min(...prices) : 0;
  }
  return Math.floor((Number(p.price) * (100 - Number(p.discount_percent || 0))) / 100);
}

// O'lchamlarga qarab narx har xil bo'lsa "dan" ko'rsatiladi
export function hasRange(p) {
  return p.pricing_type === 'weight' && new Set(variantsOf(p).map((v) => variantFinal(p, v))).size > 1;
}

export const isNew = (p) => Date.now() - new Date(p.created_at).getTime() < 14 * 86400000;
export const sortedImages = (p) => [...(p.images || [])].sort((a, b) => a.position - b.position);
export const mainImage = (p) => sortedImages(p)[0]?.url || null;
export const totalStock = (p) => variantsOf(p).reduce((s, v) => s + v.stock, 0);
