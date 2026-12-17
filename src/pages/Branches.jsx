import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { useAsync } from '../lib/hooks.js';

export default function Branches() {
  const { data: branches, loading } = useAsync(async () => unwrap(await supabase.from('branches').select('*').order('id')), []);
  return (
    <>
      <h1>Filiallar</h1>
      {loading && <p className="loading">Yuklanmoqda...</p>}
      {(branches || []).map((b) => (
        <div className="box" key={b.id}>
          <h3>{b.name}</h3>
          <p>{b.address}</p>
          <p>{b.phone} {b.phone && '|'} {b.working_hours}</p>
          {b.map_url && <a href={b.map_url} target="_blank" rel="noopener noreferrer">Xaritada ko'rish</a>}
        </div>
      ))}
      {!loading && !branches?.length && <p className="empty">Filiallar boshqaruv panelidan qo'shiladi.</p>}
    </>
  );
}
