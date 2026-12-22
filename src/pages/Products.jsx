import { useParams, useSearchParams } from 'react-router-dom';
import Pager from '../components/Pager.jsx';
import ProductCard from '../components/ProductCard.jsx';
import SkeletonGrid from '../components/Skeleton.jsx';
import { fetchCategories, fetchProducts } from '../lib/data.js';
import { useAsync } from '../lib/hooks.js';
import { productFinal } from '../lib/pricing.js';
import NotFound from './NotFound.jsx';

const PER_PAGE = 12;

export default function Products() {
  const { section } = useParams();
  const [sp, setSp] = useSearchParams();
  const { data: products, loading, error } = useAsync(() => fetchProducts(), []);
  const { data: cats } = useAsync(fetchCategories, []);

  if (section && section !== 'kids' && section !== 'adults') return <NotFound />;

  const category = sp.get('category') || '';
  const qRaw = (sp.get('q') || '').trim();
  const sale = sp.get('sale') === '1';
  const sort = sp.get('sort') || '';
  const page = Math.max(1, Number(sp.get('page')) || 1);

  const setParam = (key, value) => {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSp(next);
  };

  let list = (products || []).filter((p) => {
    if (section && p.category?.section !== section) return false;
    if (category && String(p.category_id) !== category) return false;
    if (qRaw && !p.name.toLowerCase().includes(qRaw.toLowerCase())) return false;
    if (sale && !(p.discount_percent > 0)) return false;
    return true;
  });
  if (sort === 'cheap') list = [...list].sort((a, b) => productFinal(a) - productFinal(b));
  if (sort === 'expensive') list = [...list].sort((a, b) => productFinal(b) - productFinal(a));

  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  let title = 'Barcha mahsulotlar';
  if (section === 'kids') title = 'Bolalar uchun';
  if (section === 'adults') title = 'Kattalar uchun';
  if (qRaw) title = `Qidiruv: ${qRaw}`;
  if (sale) title = 'Chegirmalar';

  const sectionCats = (cats || []).filter((c) => !section || c.section === section);

  return (
    <>
      <h1>{title}</h1>
      <div className="filters">
        <button className={'chip' + (!category ? ' on' : '')} onClick={() => setParam('category', '')}>Hammasi</button>
        {sectionCats.map((c) => (
          <button key={c.id} className={'chip' + (category === String(c.id) ? ' on' : '')} onClick={() => setParam('category', String(c.id))}>{c.name}</button>
        ))}
        <span className="spacer" />
        <button className={'chip' + (sort === 'cheap' ? ' on' : '')} onClick={() => setParam('sort', sort === 'cheap' ? '' : 'cheap')}>Arzonroq</button>
        <button className={'chip' + (sort === 'expensive' ? ' on' : '')} onClick={() => setParam('sort', sort === 'expensive' ? '' : 'expensive')}>Qimmatroq</button>
        <button className={'chip' + (sale ? ' on' : '')} onClick={() => setParam('sale', sale ? '' : '1')}>Chegirmada</button>
      </div>

      {error && <p className="msg error">Yuklab bo'lmadi: {error.message}</p>}
      {loading && <SkeletonGrid />}
      <div className="grid">
        {shown.map((p) => <ProductCard key={p.id} p={p} />)}
        {!loading && !shown.length && <p className="empty">Hech narsa topilmadi.</p>}
      </div>
      <Pager page={page} pages={pages} onChange={(n) => setParam('page', String(n))} />
    </>
  );
}
