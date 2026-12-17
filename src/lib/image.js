import { supabase, BUCKET } from '../supabaseClient';

// Telefondan olingan katta rasmni 1200px gacha kichraytiradi (tez yuklanishi uchun)
export async function resizeImage(file, max = 1200, quality = 0.85) {
  if (!file.type.startsWith('image/')) throw new Error('Faqat rasm fayllarini yuklash mumkin');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Rasmni qayta ishlab bo'lmadi"))), 'image/jpeg', quality)
  );
}

// Rasmni Supabase Storage ga yuklab, ochiq havolasini qaytaradi
export async function uploadImage(file, folder) {
  const blob = await resizeImage(file);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
  });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function removeImageByUrl(url) {
  const marker = `/${BUCKET}/`;
  const i = url.indexOf(marker);
  if (i === -1) return;
  await supabase.storage.from(BUCKET).remove([url.slice(i + marker.length)]);
}
