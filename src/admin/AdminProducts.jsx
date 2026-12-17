import { useState } from 'react';
import { Link } from 'react-router-dom';
import Pager from '../components/Pager.jsx';
import { useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { fetchCategories, fetchProducts } from '../lib/data.js';
import { som } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';
import { mainImage, productFinal, totalStock } from '../lib/pricing.js';

const PER_PAGE = 30;

export default function AdminProducts() {
  const toast = useToast();
  const { data: products, loading, error, reload } = useAsync(() => fetchProducts({ includeInactive: true }), []);
  const { data: cats } = useAsync(fetchCategories, []);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState(new Set());
  const [action, setAction] = useState('discount');
  const [percent, setPercent] = useState(10);

  const list = (products || []).filter((p) => {
    if (q && !p.name.toLowerCase().includes(q.toLowerCase())) return false;
    if (cat && String(p.category_id) !== cat) return false;
    if (status === 'sale' && !(p.discount_percent > 0)) return false;
    if (status === 'hidden' && p.is_active) return false;
    return true;
  });
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const allOnPage = shown.length > 0 && shown.every((p) => sel.has(p.id));

  const toggle = (id) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleAll = () =>
    setSel((s) => {
      const n = new Set(s);
      shown.forEach((p) => (allOnPage ? n.delete(p.id) : n.add(p.id)));
      return n;
    });

  const apply = async () => {
    if (!sel.size) return toast('Avval mahsulotlarni belgilang', 'error');
    const patch =
      action === 'discount'
        ? { discount_percent: Math.min(95, Math.max(0, Number(percent) || 0)) }
        : { is_active: action === 'activate' };
    const { error: err } = await supabase.from('products').update(patch).in('id', [...sel]);
    if (err) return toast(err.message, 'error');
    toast(`${sel.size} ta mahsulot yangilandi`);
    setSel(new Set());
    reload();
  };

  return (
    <>
      <div className="head"><h1>Mahsulotlar</h1><Link className="btn" to="/admin/products/new">+ Yangi mahsulot</Link></div>

      <div className="filters">
        <input className="input" placeholder="Nomi bo'yicha qidirish..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }}>
          <option value="">Barcha kategoriyalar</option>
          {(cats || []).map((c) => <option key={c.id} value={c.id}>{c.section === 'kids' ? 'Bolalar' : 'Kattalar'} / {c.name}</option>)}
        </select>
        <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Hammasi</option>
          <option value="sale">Chegirmadagilar</option>
          <option value="hidden">Sotuvda emas</option>
        </select>
      </div>

      <div className="bulk">
        <b>Belgilanganlar bilan ({sel.size}):</b>
        <select className="input" value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="discount">Chegirma qo'yish</option>
          <option value="activate">Sotuvga qaytarish</option>
          <option value="deactivate">Sotuvdan olish</option>
        </select>
        {action === 'discount' && (<><input className="input num" type="number" min="0" max="95" value={percent} onChange={(e) => setPercent(e.target.value)} /> %</>)}
        <button className="btn" onClick={apply}>Qo'llash</button>
        {action === 'discount' && <small className="muted">Chegirmani olib tashlash uchun 0 yozing.</small>}
      </div>

      {error && <div className="msg error">{error.message}</div>}
      <div className="table-wrap">
        <table className="tbl big">
          <thead>
            <tr><th><input type="checkbox" checked={allOnPage} onChange={toggleAll} /></th><th></th><th>Nomi</th><th>Kategoriya</th><th>Narx</th><th>Chegirma</th><th>Qoldiq</th><th>Holat</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map((p) => {
              const img = mainImage(p);
              return (
                <tr key={p.id} className={p.is_active ? '' : 'off'}>
                  <td><input type="checkbox" checked={sel.has(p.id)} onChange={() => toggle(p.id)} /></td>
                  <td>{img ? <img className="thumb-s" src={img} alt="" /> : <span className="thumb-s">👕</span>}</td>
                  <td><Link to={`/admin/products/${p.id}`}><b>{p.name}</b></Link></td>
                  <td>{p.category?.name}</td>
                  <td>
                    {som(productFinal(p))} so'm
                    {p.pricing_type === 'weight' && <><br /><small className="muted">1 kg = {som(p.price_per_kg)}</small></>}
                  </td>
                  <td>{p.discount_percent > 0 ? <span className="badge st-new">-{p.discount_percent}%</span> : '-'}</td>
                  <td>{totalStock(p)}</td>
                  <td>{p.is_active ? <span className="badge st-done">Sotuvda</span> : <span className="badge st-canceled">Yashirin</span>}</td>
                  <td className="right"><Link to={`/admin/products/${p.id}`}>Tahrirlash</Link></td>
                </tr>
              );
            })}
            {!loading && !shown.length && <tr><td colSpan="9" className="muted">Mahsulot topilmadi.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </>
  );
}
