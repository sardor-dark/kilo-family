import { Link } from 'react-router-dom';
import { useAuth } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { fmtDate, som, statusLabel } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';

export default function MyOrders() {
  const { user, ready } = useAuth();
  const { data: orders, loading } = useAsync(
    async () => (user ? unwrap(await supabase.from('orders').select('*, items:order_items(*)').eq('user_id', user.id).order('created_at', { ascending: false })) : []),
    [user?.id]
  );

  if (!ready) return <p className="loading">Yuklanmoqda...</p>;
  if (!user) {
    return (
      <div className="box center">
        <h1>Buyurtmalarim</h1>
        <p>Buyurtmalaringizni ko'rish uchun akkauntga kiring.</p>
        <Link className="btn" to="/login?next=/orders">Kirish</Link>
      </div>
    );
  }
  return (
    <>
      <h1>Buyurtmalarim</h1>
      {loading && <p className="loading">Yuklanmoqda...</p>}
      {(orders || []).map((o) => (
        <div className="box" key={o.id}>
          <b>Buyurtma #{o.id}</b> <small>{fmtDate(o.created_at)}</small>
          <span className="status">{statusLabel(o.status)}</span>
          <ul className="plain">
            {o.items.map((i) => (
              <li key={i.id}>{i.product_name} - {i.size} {i.color} × {i.quantity} = {som(i.price * i.quantity)} so'm</li>
            ))}
          </ul>
          <b>Jami: {som(o.items.reduce((s, i) => s + i.price * i.quantity, 0))} so'm</b>
        </div>
      ))}
      {!loading && !orders?.length && <p className="empty">Hali buyurtma bermagansiz. <Link to="/products">Xarid qilish</Link></p>}
    </>
  );
}
