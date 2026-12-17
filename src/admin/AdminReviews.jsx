import { Link } from 'react-router-dom';
import { useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { fmtDate, stars } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';

export default function AdminReviews() {
  const toast = useToast();
  const { data: reviews, loading, error, reload } = useAsync(
    async () => unwrap(await supabase.from('reviews').select('*, product:products(id, name)').order('created_at', { ascending: false }).limit(300)),
    []
  );

  const toggle = async (r) => {
    const { error: err } = await supabase.rpc('set_review_visibility', { p_review: r.id, p_visible: !r.is_visible });
    if (err) return toast(err.message, 'error');
    reload();
  };
  const remove = async (r) => {
    if (!window.confirm("Izoh o'chirilsinmi?")) return;
    const { error: err } = await supabase.from('reviews').delete().eq('id', r.id);
    if (err) return toast(err.message, 'error');
    toast("Izoh o'chirildi");
    reload();
  };

  return (
    <>
      <div className="head"><h1>Izohlar</h1></div>
      {error && <div className="msg error">{error.message}</div>}
      <div className="table-wrap">
        <table className="tbl big">
          <thead><tr><th>Mahsulot</th><th>Kim</th><th>Baho</th><th>Izoh</th><th>Sana</th><th>Holat</th><th></th></tr></thead>
          <tbody>
            {(reviews || []).map((r) => (
              <tr key={r.id} className={r.is_visible ? '' : 'off'}>
                <td>{r.product ? <Link to={`/product/${r.product.id}`} target="_blank">{r.product.name}</Link> : '-'}</td>
                <td>{r.author_name || 'Mijoz'}</td>
                <td className="stars">{stars(r.rating)}</td>
                <td className="wrap-text">{r.text}</td>
                <td className="muted">{fmtDate(r.created_at)}</td>
                <td>{r.is_visible ? <span className="badge st-done">Ko'rinadi</span> : <span className="badge st-canceled">Yashirin</span>}</td>
                <td className="right nowrap">
                  <button className="link" onClick={() => toggle(r)}>{r.is_visible ? 'Yashirish' : "Ko'rsatish"}</button>
                  <button className="link danger" onClick={() => remove(r)}>O'chirish</button>
                </td>
              </tr>
            ))}
            {!loading && !reviews?.length && <tr><td colSpan="7" className="muted">Hali izoh yo'q.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
