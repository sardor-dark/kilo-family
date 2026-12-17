import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Pager from '../components/Pager.jsx';
import { useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { fmtDate, kg, som, STATUSES, statusLabel } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';

const PER_PAGE = 30;
const orderTotal = (items) => items.reduce((s, i) => s + i.price * i.quantity, 0);

export function AdminOrders() {
  const { data: orders, loading, error } = useAsync(
    async () => unwrap(await supabase.from('orders').select('*, items:order_items(price, quantity)').order('created_at', { ascending: false }).limit(500)),
    []
  );
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const list = (orders || []).filter((o) => {
    if (status && o.status !== status) return false;
    if (q) {
      const s = q.toLowerCase();
      if (!(o.full_name.toLowerCase().includes(s) || o.phone.includes(s) || String(o.id) === s.replace('#', ''))) return false;
    }
    return true;
  });
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <div className="head"><h1>Buyurtmalar</h1></div>
      <div className="chips">
        <button className={'chip' + (!status ? ' on' : '')} onClick={() => { setStatus(''); setPage(1); }}>Hammasi</button>
        {STATUSES.map(([code, label]) => (
          <button key={code} className={'chip' + (status === code ? ' on' : '')} onClick={() => { setStatus(code); setPage(1); }}>{label}</button>
        ))}
      </div>
      <div className="filters">
        <input className="input" placeholder="Ism, telefon yoki buyurtma raqami..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </div>
      {error && <div className="msg error">{error.message}</div>}
      <div className="table-wrap">
        <table className="tbl big">
          <thead><tr><th>№</th><th>Mijoz</th><th>Telefon</th><th>Jami</th><th>Holat</th><th>Sana</th><th></th></tr></thead>
          <tbody>
            {shown.map((o) => (
              <tr key={o.id}>
                <td><Link to={`/admin/orders/${o.id}`}>#{o.id}</Link></td>
                <td>{o.full_name}</td>
                <td>{o.phone}</td>
                <td>{som(orderTotal(o.items))} so'm</td>
                <td><span className={`badge st-${o.status}`}>{statusLabel(o.status)}</span></td>
                <td className="muted">{fmtDate(o.created_at)}</td>
                <td className="right"><Link to={`/admin/orders/${o.id}`}>Ochish</Link></td>
              </tr>
            ))}
            {!loading && !shown.length && <tr><td colSpan="7" className="muted">Buyurtma yo'q.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} onChange={setPage} />
    </>
  );
}

export function AdminOrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, reload } = useAsync(
    async () => unwrap(await supabase.from('orders').select('*, items:order_items(*)').eq('id', id).maybeSingle()),
    [id]
  );

  const setStatus = async (s) => {
    const { error } = await supabase.rpc('set_order_status', { p_order: Number(id), p_status: s });
    if (error) return toast(error.message, 'error');
    toast('Holat yangilandi');
    reload();
  };

  if (loading) return <p className="muted">Yuklanmoqda...</p>;
  if (!order) return <div className="msg error">Buyurtma topilmadi. <Link to="/admin/orders">Ro'yxatga</Link></div>;

  const weight = order.items.reduce((s, i) => s + i.weight_grams * i.quantity, 0);

  return (
    <>
      <div className="head"><h1>Buyurtma #{order.id}</h1><Link className="btn btn-light" to="/admin/orders">← Ro'yxatga</Link></div>
      <div className="two">
        <div className="box">
          <h3>Mijoz</h3>
          <p><b>{order.full_name}</b></p>
          <p>Telefon: <a href={`tel:${order.phone}`}>{order.phone}</a></p>
          <p>Manzil: {order.address}</p>
          <p className="muted">{fmtDate(order.created_at)}{order.user_id ? " · ro'yxatdan o'tgan mijoz" : ' · mehmon'}</p>
        </div>
        <div className="box">
          <h3>Holat: <span className={`badge st-${order.status}`}>{statusLabel(order.status)}</span></h3>
          {order.status === 'canceled' ? (
            <p className="muted">Bekor qilingan buyurtmani o'zgartirib bo'lmaydi.</p>
          ) : (
            <>
              <div className="status-form">
                {STATUSES.map(([code, label]) => (
                  <button key={code} className={'btn' + (code === order.status ? '' : ' btn-light')} disabled={code === order.status} onClick={() => setStatus(code)}>{label}</button>
                ))}
              </div>
              <p className="muted">"Bekor qilindi" tanlansa, mahsulotlar omborga qaytadi.</p>
            </>
          )}
        </div>
      </div>
      <div className="box">
        <h3>Mahsulotlar</h3>
        <table className="tbl">
          <thead><tr><th>Mahsulot</th><th>Narx</th><th>Soni</th><th>Og'irlik</th><th>Jami</th></tr></thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}><td>{i.product_name} - {i.size} {i.color}</td><td>{som(i.price)}</td><td>{i.quantity}</td><td>{kg(i.weight_grams)}</td><td>{som(i.price * i.quantity)}</td></tr>
            ))}
            <tr><th colSpan="3">Jami</th><th>{kg(weight)}</th><th>{som(orderTotal(order.items))} so'm</th></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
