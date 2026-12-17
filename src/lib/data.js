import { supabase } from '../supabaseClient';

export function unwrap(res) {
  if (res.error) throw res.error;
  return res.data;
}

const PRODUCT_SELECT =
  '*, category:categories(id,name,section), images:product_images(id,url,position), variants:product_variants(id,size,color,weight_grams,stock)';

function tidy(p) {
  return p && { ...p, variants: [...(p.variants || [])].sort((a, b) => a.id - b.id) };
}

export async function fetchProducts({ includeInactive = false } = {}) {
  let q = supabase.from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false });
  if (!includeInactive) q = q.eq('is_active', true);
  return unwrap(await q).map(tidy);
}

export async function fetchProduct(id) {
  return tidy(unwrap(await supabase.from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle()));
}

export async function fetchCategories() {
  return unwrap(await supabase.from('categories').select('*').order('section').order('name'));
}
