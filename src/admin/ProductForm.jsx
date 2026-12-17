import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { fetchCategories, fetchProduct, unwrap } from '../lib/data.js';
import { som } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';
import { removeImageByUrl, uploadImage } from '../lib/image.js';
import { sortedImages, variantFinal } from '../lib/pricing.js';

const BLANK = { category_id: '', name: '', description: '', pricing_type: 'weight', price_per_kg: '', price: '', discount_percent: 0, is_active: true };
let seq = 0;
const nk = () => `n${++seq}`;
const emptyVariant = () => ({ key: nk(), size: '', color: '', weight_grams: '', stock: '' });

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useToast();
  const fileRef = useRef(null);

  const { data: cats } = useAsync(fetchCategories, []);
  const { data: loaded, loading } = useAsync(() => (isNew ? null : fetchProduct(id)), [id]);

  const [form, setForm] = useState(BLANK);
  const [variants, setVariants] = useState([emptyVariant()]);
  const [images, setImages] = useState([]);
  const [removedVariants, setRemovedVariants] = useState([]);
  const [removedImages, setRemovedImages] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loaded) return;
    setForm({
      category_id: String(loaded.category_id),
      name: loaded.name,
      description: loaded.description,
      pricing_type: loaded.pricing_type,
      price_per_kg: loaded.price_per_kg || '',
      price: loaded.price || '',
      discount_percent: loaded.discount_percent,
      is_active: loaded.is_active,
    });
    setVariants(
      loaded.variants.length
        ? loaded.variants.map((v) => ({ key: `v${v.id}`, id: v.id, size: v.size, color: v.color, weight_grams: v.weight_grams, stock: v.stock }))
        : [emptyVariant()]
    );
    setImages(sortedImages(loaded).map((im) => ({ key: `i${im.id}`, id: im.id, url: im.url })));
    setRemovedVariants([]);
    setRemovedImages([]);
  }, [loaded]);

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const byWeight = form.pricing_type === 'weight';

  const setV = (key, name, value) => setVariants((vs) => vs.map((v) => (v.key === key ? { ...v, [name]: value } : v)));
  const dropV = (v) => {
    if (v.id) setRemovedVariants((r) => [...r, v.id]);
    setVariants((vs) => vs.filter((x) => x.key !== v.key));
  };

  const calc = (v) => {
    const p = {
      pricing_type: form.pricing_type,
      price_per_kg: Number(form.price_per_kg) || 0,
      price: Number(form.price) || 0,
      discount_percent: Number(form.discount_percent) || 0,
    };
    const n = variantFinal(p, { weight_grams: Number(v.weight_grams) || 0 });
    return n ? `${som(n)} so'm` : '-';
  };

  const pickFiles = (e) => {
    const added = [...e.target.files].map((file) => ({ key: nk(), file, url: URL.createObjectURL(file) }));
    setImages((im) => [...im, ...added]);
    e.target.value = '';
  };
  const makeMain = (key) => setImages((im) => [im.find((x) => x.key === key), ...im.filter((x) => x.key !== key)]);
  const dropImg = (img) => {
    if (img.id) setRemovedImages((r) => [...r, { id: img.id, url: img.url }]);
    setImages((im) => im.filter((x) => x.key !== img.key));
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.category_id) return toast('Kategoriyani tanlang', 'error');
    if (!form.name.trim()) return toast('Nomini yozing', 'error');
    if (byWeight && !Number(form.price_per_kg)) return toast('1 kg narxini kiriting', 'error');
    if (!byWeight && !Number(form.price)) return toast('Dona narxini kiriting', 'error');

    setSaving(true);
    try {
      const payload = {
        category_id: Number(form.category_id),
        name: form.name.trim(),
        description: form.description,
        pricing_type: form.pricing_type,
        price_per_kg: Number(form.price_per_kg) || 0,
        price: Number(form.price) || 0,
        discount_percent: Math.min(95, Math.max(0, Number(form.discount_percent) || 0)),
        is_active: form.is_active,
      };
      let productId = id ? Number(id) : null;
      if (isNew) productId = unwrap(await supabase.from('products').insert(payload).select('id').single()).id;
      else unwrap(await supabase.from('products').update(payload).eq('id', productId));

      // --- o'lchamlar ---
      const clean = (v) => ({ size: v.size.trim(), color: (v.color || '').trim(), weight_grams: Number(v.weight_grams) || 0, stock: Number(v.stock) || 0 });
      const emptyExisting = variants.filter((v) => v.id && !v.size.trim()).map((v) => v.id);
      const toDelete = [...removedVariants, ...emptyExisting];
      if (toDelete.length) unwrap(await supabase.from('product_variants').delete().in('id', toDelete));
      for (const v of variants.filter((x) => x.id && x.size.trim())) {
        unwrap(await supabase.from('product_variants').update(clean(v)).eq('id', v.id));
      }
      const fresh = variants.filter((x) => !x.id && x.size.trim()).map((v) => ({ product_id: productId, ...clean(v) }));
      if (fresh.length) unwrap(await supabase.from('product_variants').insert(fresh));

      // --- rasmlar ---
      for (const r of removedImages) {
        unwrap(await supabase.from('product_images').delete().eq('id', r.id));
        removeImageByUrl(r.url).catch(() => {});
      }
      const orderIds = [];
      for (const img of images) {
        if (img.file) {
          const url = await uploadImage(img.file, `products/${productId}`);
          const row = unwrap(await supabase.from('product_images').insert({ product_id: productId, url, position: 0 }).select('id').single());
          orderIds.push(row.id);
        } else {
          orderIds.push(img.id);
        }
      }
      for (let i = 0; i < orderIds.length; i++) {
        unwrap(await supabase.from('product_images').update({ position: i }).eq('id', orderIds[i]));
      }

      toast('Mahsulot saqlandi');
      navigate('/admin/products');
    } catch (err) {
      toast(err.message || 'Xatolik', 'error');
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!window.confirm("Mahsulot butunlay o'chirilsinmi? Buyurtmalar tarixi saqlanib qoladi.")) return;
    const imgs = images.filter((i) => i.id).map((i) => i.url);
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) return toast(error.message, 'error');
    imgs.forEach((u) => removeImageByUrl(u).catch(() => {}));
    toast("Mahsulot o'chirildi");
    navigate('/admin/products');
  };

  if (!isNew && loading) return <p className="muted">Yuklanmoqda...</p>;
  if (!isNew && !loading && !loaded) return <div className="msg error">Mahsulot topilmadi. <Link to="/admin/products">Ro'yxatga</Link></div>;

  return (
    <>
      <div className="head">
        <h1>{isNew ? 'Yangi mahsulot' : 'Mahsulotni tahrirlash'}</h1>
        {!isNew && <Link className="btn btn-light" to={`/product/${id}`} target="_blank">Saytda ko'rish ↗</Link>}
      </div>

      <form onSubmit={save}>
        <div className="box">
          <div className="fgrid">
            <div className="field">
              <label>Kategoriya</label>
              <select className="input" value={form.category_id} onChange={(e) => set('category_id', e.target.value)} required>
                <option value="">Tanlang...</option>
                {(cats || []).map((c) => <option key={c.id} value={c.id}>{c.section === 'kids' ? 'Bolalar uchun' : 'Kattalar uchun'} / {c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Nomi</label>
              <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} required />
            </div>
            <div className="field wide">
              <label>Tavsif</label>
              <textarea className="input" rows="3" value={form.description} onChange={(e) => set('description', e.target.value)} />
            </div>
            <div className="field">
              <label>Narx turi</label>
              <select className="input" value={form.pricing_type} onChange={(e) => set('pricing_type', e.target.value)}>
                <option value="weight">Og'irlik bo'yicha (1 kg narxi × og'irligi)</option>
                <option value="fixed">Dona narxi (belgilangan narx)</option>
              </select>
            </div>
            {byWeight ? (
              <div className="field">
                <label>1 kg narxi (so'm)</label>
                <input className="input" type="number" min="0" value={form.price_per_kg} onChange={(e) => set('price_per_kg', e.target.value)} />
                <small className="muted">Og'irlikni pastdagi o'lcham qatorlarida kiriting.</small>
              </div>
            ) : (
              <div className="field">
                <label>Dona narxi (so'm)</label>
                <input className="input" type="number" min="0" value={form.price} onChange={(e) => set('price', e.target.value)} />
              </div>
            )}
            <div className="field">
              <label>Chegirma (%)</label>
              <input className="input" type="number" min="0" max="95" value={form.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} />
              <small className="muted">0 = chegirma yo'q</small>
            </div>
            <div className="field">
              <label>Sotuvda</label>
              <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
            </div>
          </div>
        </div>

        <div className="box">
          <h3>Rasmlar</h3>
          <p className="muted">Birinchi rasm asosiy bo'ladi. Telefondan olingan katta rasmlar avtomatik kichraytiriladi.</p>
          <div className="imgs">
            {images.map((img, k) => (
              <div className="imgbox" key={img.key}>
                <img src={img.url} alt="" />
                {k === 0 ? <span className="main-tag">Asosiy</span> : <button type="button" className="link" onClick={() => makeMain(img.key)}>Asosiy qilish</button>}
                <button type="button" className="link danger" onClick={() => dropImg(img)}>O'chirish</button>
              </div>
            ))}
            <button type="button" className="addimg" onClick={() => fileRef.current.click()}>+<small>Rasm qo'shish</small></button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={pickFiles} />
        </div>

        <div className="box">
          <h3>O'lchamlar, og'irlik va qoldiq</h3>
          <p className="muted">Har bir o'lcham uchun kiyimning tarozida tortilgan og'irligini gramm bilan yozing. Narx avtomatik hisoblanadi.</p>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>O'lcham</th><th>Rang</th><th>Og'irlik (g)</th><th>Qoldiq (dona)</th><th>Narxi</th><th></th></tr></thead>
              <tbody>
                {variants.map((v) => (
                  <tr key={v.key}>
                    <td><input className="input" value={v.size} placeholder="masalan 4-5 yosh" onChange={(e) => setV(v.key, 'size', e.target.value)} /></td>
                    <td><input className="input" value={v.color} onChange={(e) => setV(v.key, 'color', e.target.value)} /></td>
                    <td><input className="input" type="number" min="0" value={v.weight_grams} onChange={(e) => setV(v.key, 'weight_grams', e.target.value)} /></td>
                    <td><input className="input" type="number" min="0" value={v.stock} onChange={(e) => setV(v.key, 'stock', e.target.value)} /></td>
                    <td className="calc">{calc(v)}</td>
                    <td><button type="button" className="link danger" onClick={() => dropV(v)}>O'chirish</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="btn btn-light" onClick={() => setVariants((vs) => [...vs, emptyVariant()])}>+ O'lcham qo'shish</button>
        </div>

        <button className="btn" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>{' '}
        <Link className="btn btn-light" to="/admin/products">Bekor qilish</Link>
      </form>

      {!isNew && (
        <div className="danger-zone">
          <button className="btn btn-danger" onClick={del}>Mahsulotni o'chirish</button>
          <small className="muted">Yashirish uchun "Sotuvda" belgisini olib tashlash yetarli.</small>
        </div>
      )}
    </>
  );
}
