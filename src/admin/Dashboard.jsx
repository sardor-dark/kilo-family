import { Link } from 'react-router-dom';
import CountUp from '../components/CountUp.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { fmtDate, som, statusLabel } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';

async function count(query) {
  const { count: n, error } = await query;
  if (error) throw error;
  return n || 0;
}

function series(rows) {
  const out = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - k);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const n = rows.filter((r) => {
      const t = new Date(r.created_at);
      return t >= d && t < next;
    }).length;
    out.push({ label: `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`, count: n });
  }
  const top = Math.max(1, ...out.map((o) => o.count));
  return out.map((o) => ({ ...o, pct: o.count ? Math.max(6, Math.round((o.count * 100) / top)) : 3 }));
}

async function load() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const week = new Date(today);
  week.setDate(week.getDate() - 6);
  const iso = (d) => d.toISOString();
  const head = { count: 'exact', head: true };

  const [usersTotal, usersToday, usersWeek, usersGoogle, ordersNew, ordersToday, productsTotal, reviewsTotal] = await Promise.all([
    count(supabase.from('profiles').select('id', head).eq('is_admin', false)),
    count(supabase.from('profiles').select('id', head).eq('is_admin', false).gte('created_at', iso(today))),
    count(supabase.from('profiles').select('id', head).eq('is_admin', false).gte('created_at', iso(week))),
    count(supabase.from('profiles').select('id', head).eq('provider', 'google')),
    count(supabase.from('orders').select('id', head).eq('status', 'new')),
    count(supabase.from('orders').select('id', head).gte('created_at', iso(today))),
    count(supabase.from('products').select('id', head)),
    count(supabase.from('reviews').select('id', head)),
  ]);

  const monthItems = unwrap(
    await supabase.from('order_items').select('price, quantity, orders!inner(status, created_at)').neq('orders.status', 'canceled').gte('orders.created_at', iso(month))
  );
  const revenue = monthItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const recentOrders = unwrap(await supabase.from('orders').select('*, items:order_items(price, quantity)').order('created_at', { ascending: false }).limit(8));
  const recentUsers = unwrap(await supabase.from('profiles').select('*').eq('is_admin', false).order('created_at', { ascending: false }).limit(8));
  const low = unwrap(await supabase.from('product_variants').select('id, size, color, stock, product:products(id, name, is_active)').lte('stock', 3).order('stock').limit(40))
    .filter((v) => v.product && v.product.is_active)
    .slice(0, 10);
  const weekUsers = unwrap(await supabase.from('profiles').select('created_at').eq('is_admin', false).gte('created_at', iso(week)));
  const weekOrders = unwrap(await supabase.from('orders').select('created_at').gte('created_at', iso(week)));

  return {
    usersTotal, usersToday, usersWeek, usersGoogle, ordersNew, ordersToday, productsTotal, reviewsTotal, revenue,
    recentOrders, recentUsers, low, usersChart: series(weekUsers), ordersChart: series(weekOrders),
  };
}

function Bars({ data, alt }) {
  return (
    <div className={'bars' + (alt ? ' alt' : '')}>
      {data.map((d) => (
        <div className="bar" key={d.label}><b>{d.count}</b><i style={{ height: `${d.pct}%` }} /><span>{d.label}</span></div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { data: d, loading, error } = useAsync(load, []);
  if (error) return <div className="msg error">Yuklab bo'lmadi: {error.message}</div>;
  if (loading || !d) return <p className="muted">Yuklanmoqda...</p>;

  return (
    <>
      <h1>Boshqaruv paneli</h1>
      <div className="stats">
        <Link className="stat" to="/admin/users"><b><CountUp value={d.usersTotal} /></b><span>Ro'yxatdan o'tganlar</span><small>bugun +{d.usersToday} · 7 kunda +{d.usersWeek}</small></Link>
        <div className="stat"><b><CountUp value={d.usersGoogle} /></b><span>Google orqali kirganlar</span></div>
        <Link className="stat hot" to="/admin/orders"><b><CountUp value={d.ordersNew} /></b><span>Yangi buyurtmalar</span><small>bugun: {d.ordersToday}</small></Link>
        <div className="stat"><b><CountUp value={d.revenue} format={som} /></b><span>Shu oy tushumi (so'm)</span></div>
        <Link className="stat" to="/admin/products"><b><CountUp value={d.productsTotal} /></b><span>Mahsulotlar</span></Link>
        <Link className="stat" to="/admin/reviews"><b><CountUp value={d.reviewsTotal} /></b><span>Izohlar</span></Link>
      </div>

      <div className="two">
        <div className="box"><h3>Yangi foydalanuvchilar (7 kun)</h3><Bars data={d.usersChart} /></div>
        <div className="box"><h3>Buyurtmalar (7 kun)</h3><Bars data={d.ordersChart} alt /></div>
      </div>

      <div className="two">
        <div className="box">
          <h3>So'nggi buyurtmalar <Link className="more" to="/admin/orders">Hammasi →</Link></h3>
          <table className="tbl"><tbody>
            {d.recentOrders.map((o) => (
              <tr key={o.id}>
                <td><Link to={`/admin/orders/${o.id}`}>#{o.id}</Link></td>
                <td>{o.full_name}</td>
                <td>{som(o.items.reduce((s, i) => s + i.price * i.quantity, 0))}</td>
                <td><span className={`badge st-${o.status}`}>{statusLabel(o.status)}</span></td>
              </tr>
            ))}
            {!d.recentOrders.length && <tr><td className="muted">Hali buyurtma yo'q</td></tr>}
          </tbody></table>
        </div>
        <div className="box">
          <h3>Yangi ro'yxatdan o'tganlar <Link className="more" to="/admin/users">Hammasi →</Link></h3>
          <table className="tbl"><tbody>
            {d.recentUsers.map((u) => (
              <tr key={u.id}><td>{u.full_name || '-'}</td><td>{u.email}</td><td className="muted">{fmtDate(u.created_at)}</td></tr>
            ))}
            {!d.recentUsers.length && <tr><td className="muted">Hali hech kim ro'yxatdan o'tmagan</td></tr>}
          </tbody></table>
        </div>
      </div>

      <div className="box">
        <h3>Qoldig'i kam (3 dona va undan kam)</h3>
        <table className="tbl"><tbody>
          {d.low.map((v) => (
            <tr key={v.id}><td><Link to={`/admin/products/${v.product.id}`}>{v.product.name}</Link></td><td>{v.size} {v.color}</td><td><b>{v.stock}</b> dona</td></tr>
          ))}
          {!d.low.length && <tr><td className="muted">Hammasi yetarli</td></tr>}
        </tbody></table>
      </div>
    </>
  );
}
