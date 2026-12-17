import { useState } from 'react';
import { useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { unwrap } from '../lib/data.js';
import { useAsync } from '../lib/hooks.js';
import { removeImageByUrl, uploadImage } from '../lib/image.js';

function blank(fields) {
  const o = {};
  fields.forEach((f) => {
    o[f.name] = f.default !== undefined ? f.default : f.type === 'checkbox' ? false : f.type === 'number' ? 0 : '';
  });
  return o;
}

// Oddiy jadval uchun ro'yxat + qo'shish/tahrirlash/o'chirish (kategoriya, filial, banner)
export default function SimpleCrud({ config }) {
  const { table, title, fields, label, orderBy = 'id', hint } = config;
  const toast = useToast();
  const { data: rows, loading, error, reload } = useAsync(async () => unwrap(await supabase.from(table).select('*').order(orderBy)), [table]);
  const [editing, setEditing] = useState(null); // null = forma yopiq, {} = yangi, {id,...} = tahrir
  const [values, setValues] = useState({});
  const [files, setFiles] = useState({});
  const [saving, setSaving] = useState(false);

  const open = (row) => {
    setEditing(row || {});
    setValues(row ? { ...blank(fields), ...row } : blank(fields));
    setFiles({});
  };
  const set = (name, v) => setValues((s) => ({ ...s, [name]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {};
      const toRemove = [];
      for (const f of fields) {
        let val = values[f.name];
        if (f.type === 'image') {
          const old = editing[f.name];
          val = files[f.name] ? await uploadImage(files[f.name], table) : val || null;
          if (old && val !== old) toRemove.push(old);
        } else if (f.type === 'number') {
          val = Number(val) || 0;
        }
        payload[f.name] = val;
      }
      if (editing.id) unwrap(await supabase.from(table).update(payload).eq('id', editing.id));
      else unwrap(await supabase.from(table).insert(payload));
      toRemove.forEach((u) => removeImageByUrl(u).catch(() => {}));
      toast('Saqlandi');
      setEditing(null);
      reload();
    } catch (err) {
      toast(err.message || 'Xatolik', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm("O'chirilsinmi?")) return;
    const { error: err } = await supabase.from(table).delete().eq('id', row.id);
    if (err) {
      return toast(err.code === '23503' ? "Buni o'chirib bo'lmaydi: unga bog'langan ma'lumotlar bor (masalan, kategoriyada mahsulotlar)" : err.message, 'error');
    }
    fields.filter((f) => f.type === 'image' && row[f.name]).forEach((f) => removeImageByUrl(row[f.name]).catch(() => {}));
    toast("O'chirildi");
    reload();
  };

  return (
    <>
      <div className="head"><h1>{title}</h1>{!editing && <button className="btn" onClick={() => open(null)}>+ Qo'shish</button>}</div>
      {hint && <p className="muted">{hint}</p>}
      {error && <div className="msg error">{error.message}</div>}

      {editing && (
        <form className="box narrow" onSubmit={save}>
          <h3>{editing.id ? 'Tahrirlash' : "Yangi qo'shish"}</h3>
          {fields.map((f) => (
            <div className="field" key={f.name}>
              <label>{f.label}</label>
              {f.type === 'select' ? (
                <select className="input" value={values[f.name]} onChange={(e) => set(f.name, e.target.value)}>
                  {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              ) : f.type === 'checkbox' ? (
                <input type="checkbox" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
              ) : f.type === 'image' ? (
                <div>
                  {(files[f.name] || values[f.name]) && (
                    <div className="imgbox">
                      <img src={files[f.name] ? URL.createObjectURL(files[f.name]) : values[f.name]} alt="" />
                      <button type="button" className="link danger" onClick={() => { setFiles((s) => ({ ...s, [f.name]: null })); set(f.name, ''); }}>Olib tashlash</button>
                    </div>
                  )}
                  <input type="file" accept="image/*" onChange={(e) => setFiles((s) => ({ ...s, [f.name]: e.target.files[0] || null }))} />
                </div>
              ) : (
                <input
                  className="input"
                  type={f.type === 'color' ? 'color' : f.type === 'number' ? 'number' : 'text'}
                  value={values[f.name]}
                  required={!f.optional && f.type !== 'color' && f.type !== 'number'}
                  onChange={(e) => set(f.name, e.target.value)}
                />
              )}
            </div>
          ))}
          <button className="btn" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>{' '}
          <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Bekor qilish</button>
        </form>
      )}

      <div className="box">
        <table className="tbl"><tbody>
          {(rows || []).map((r) => (
            <tr key={r.id}>
              <td>{label(r)}</td>
              <td className="right nowrap">
                <button className="link" onClick={() => open(r)}>Tahrirlash</button>
                <button className="link danger" onClick={() => remove(r)}>O'chirish</button>
              </td>
            </tr>
          ))}
          {!loading && !rows?.length && <tr><td className="muted">Hozircha bo'sh.</td></tr>}
        </tbody></table>
      </div>
    </>
  );
}
