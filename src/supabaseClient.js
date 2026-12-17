import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && key);
export const BUCKET = 'shop-images';

// Kalitlar yo'q bo'lsa ham ilova qulamasin: SetupNotice sahifasi ko'rsatiladi
export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder-key');
