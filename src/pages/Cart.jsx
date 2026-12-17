import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth, useCart, useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { kg, som } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';
import { variantFinal } from '../lib/pricing.js';

export default function Cart() {
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const ids = cart.items.map((i) => i.variantId);

  const { data: variants, loading } = useAsync(
    async () =>
      ids.length
        ? unwrap(
            await supabase
              .from('product_variants')
              .select('*, product:products(id,name,pricing_type,price,price_per_kg,discount_percent,is_active)')
              .in('id', ids)
          )
        : [],
    [ids.join(',')]
  );

  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.full_name) setForm((f) => (f.name ? f : { ...f, name: profile.full_name }));
  }, [profile?.full_name]);

  const rows = cart.items.map((item) => {
    const v = (variants || []).find((x) => x.id === item.variantId);
    const ok = v && v.product && v.product.is_active;
    return { item, v: ok ? v : null, price: ok ? variantFinal(v.product, v) : 0 };
  });
  const good = rows.filter((r) => r.v);
  const total = good.reduce((s, r) => s + r.price * r.item.qty, 0);
  const weight = good.reduce((s, r) => s + r.v.weight_grams * r.item.qty, 0);

  const plus = (r) => {
    if (r.item.qty + 1 > r.v.stock) return toast('Omborda boshqa qolmagan', 'error');
    cart.setQty(r.item.variantId, r.item.qty + 1);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!good.length) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('place_order', {
      p_name: form.name,
      p_phone: form.phone,
      p_address: form.address,
      p_items: good.map((r) => ({ variant_id: r.v.id, qty: r.item.qty })),
    });
    setBusy(false);
    if (error) return toast(error.message, 'error');
    cart.clear();
    navigate('/order/done', { state: { id: data.id, total: data.total, phone: form.phone } });
  };

  if (!cart.items.length) {
    return (
      <>
        <h1>Savat</h1>
        <p className="empty">Savat bo'sh. <Link to="/products">Xarid qilishni boshlang</Link>.</p>
      </>
    );
  }

  return (
    <>
      <h1>Savat</h1>
      {loading && <p className="loading">Yuklanmoqda...</p>}
      <div className="table-wrap">
        <table className="table">
          <tbody>
            {rows.map((r) => (
              <tr key={r.item.variantId}>
                <td>
                  {r.v ? (
                    <>
                      <Link to={`/product/${r.v.product.id}`}>{r.v.product.name} - {r.v.size} {r.v.color}</Link>
                      {r.item.qty > r.v.stock && <><br /><small className="warn">Omborda faqat {r.v.stock} dona bor</small></>}
                    </>
                  ) : (
                    <span className="warn">{loading ? '...' : 'Mahsulot mavjud emas'}</span>
                  )}
                </td>
                <td className="qty">
                  {r.v && (
                    <>
                      <button className="qbtn" onClick={() => cart.setQty(r.item.variantId, r.item.qty - 1)} aria-label="Kamaytirish">−</button>
                      <span>{r.item.qty}</span>
                      <button className="qbtn" onClick={() => plus(r)} aria-label="Ko'paytirish">+</button>
                    </>
                  )}
                </td>
                <td>{r.v && <>{som(r.price * r.item.qty)} so'm{r.v.weight_grams > 0 && <><br /><small>{kg(r.v.weight_grams * r.item.qty)}</small></>}</>}</td>
                <td><button className="link-btn small" onClick={() => cart.remove(r.item.variantId)}>O'chirish</button></td>
              </tr>
            ))}
            {weight > 0 && <tr><td colSpan="4">Umumiy og'irlik: <b>{kg(weight)}</b></td></tr>}
            <tr><th colSpan="2">Jami</th><th colSpan="2">{som(total)} so'm</th></tr>
          </tbody>
        </table>
      </div>

      {good.length > 0 && (
        <>
          <h2>Buyurtma berish</h2>
          <form className="form" onSubmit={submit}>
            <input placeholder="Ismingiz" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input type="tel" placeholder="Telefon: +998 ..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <input placeholder="Yetkazib berish manzili" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
            <p className="hint">To'lov: naqd (yetkazganda yoki filialda).</p>
            <button className="btn" disabled={busy}>{busy ? 'Yuborilmoqda...' : 'Buyurtma berish'}</button>
          </form>
        </>
      )}
    </>
  );
}
