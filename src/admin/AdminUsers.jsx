import { useState } from 'react';
import { useAuth, useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { fmtDate } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';

export default function AdminUsers() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useAsync(async () => {
    const profiles = unwrap(await supabase.from('profiles').select('*').order('created_at', { ascending: false }));
    const orders = unwrap(await supabase.from('orders').select('user_id'));
    const counts = {};
    orders.forEach((o) => {
      if (o.user_id) counts[o.user_id] = (counts[o.user_id] || 0) + 1;
    });
    return { profiles, counts };
  }, []);

  const profiles = data?.profiles || [];
  const total = profiles.filter((p) => !p.is_admin).length;
  const list = profiles.filter((p) => !q || `${p.full_name} ${p.email}`.toLowerCase().includes(q.toLowerCase()));

  const toggleAdmin = async (p) => {
    const make = !p.is_admin;
    if (!window.confirm(make ? `${p.email} ga admin huquqini berasizmi?` : `${p.email} dan admin huquqini olasizmi?`)) return;
    const { error: err } = await supabase.rpc('set_admin', { p_user: p.id, p_value: make });
    if (err) return toast(err.message, 'error');
    toast('Yangilandi');
    reload();
  };

  return (
    <>
      <div className="head"><h1>Foydalanuvchilar</h1><span className="big-num">{total} <small>ta ro'yxatdan o'tgan</small></span></div>
      <div className="filters"><input className="input" placeholder="Ism yoki email..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {error && <div className="msg error">{error.message}</div>}
      <div className="table-wrap">
        <table className="tbl big">
          <thead><tr><th>Ism</th><th>Email</th><th>Qo'shilgan sana</th><th>Google</th><th>Buyurtmalar</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>{p.full_name || '-'} {p.is_admin && <span className="badge st-confirmed">admin</span>}</td>
                <td>{p.email}</td>
                <td>{fmtDate(p.created_at)}</td>
                <td>{p.provider === 'google' ? '✔' : '-'}</td>
                <td>{data.counts[p.id] || 0}</td>
                <td className="right">{p.id !== me?.id && <button className="link" onClick={() => toggleAdmin(p)}>{p.is_admin ? 'Adminlikni olish' : 'Admin qilish'}</button>}</td>
              </tr>
            ))}
            {!loading && !list.length && <tr><td colSpan="6" className="muted">Hech kim topilmadi.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
