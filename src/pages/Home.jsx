import { Link } from 'react-router-dom';
import Carousel from '../components/Carousel.jsx';
import ProductCard from '../components/ProductCard.jsx';
import SkeletonGrid from '../components/Skeleton.jsx';
import { supabase } from '../supabaseClient';
import { fetchProducts, unwrap } from '../lib/data.js';
import { useAsync } from '../lib/hooks.js';

const DEFAULT_SLIDES = [
  { key: 'd1', title: "Kiyim narxi uning og'irligiga qarab", subtitle: "Kg narxi va og'irligi ochiq yozilgan. Halol va shaffof.", cta: 'Xarid qilish', link: '/products', style: { background: 'linear-gradient(120deg,#347f7c,#47aeaa)' } },
  { key: 'd2', title: 'Chegirmadagi kiyimlar', subtitle: 'Sevimli kiyimlar qulay narxda.', cta: "Chegirmalarni ko'rish", link: '/products?sale=1', style: { background: 'linear-gradient(120deg,#f0862e,#f6b04a)' } },
  { key: 'd3', title: 'Bolalar uchun yangi kolleksiya', subtitle: "0 dan 12 yoshgacha, yumshoq va sifatli.", cta: 'Bolalar kiyimi', link: '/products/kids', style: { background: 'linear-gradient(120deg,#2f9bf0,#7cc4ff)' } },
];

export default function Home() {
  const { data: products, loading, error } = useAsync(() => fetchProducts(), []);
  const { data: banners } = useAsync(async () => unwrap(await supabase.from('banners').select('*').eq('is_active', true).order('position')), []);

  const slides = banners && banners.length
    ? banners.map((b) => ({
        key: `b${b.id}`,
        title: b.title,
        subtitle: b.subtitle,
        link: b.link,
        style: { backgroundColor: b.bg_color, backgroundImage: b.image_url ? `url('${b.image_url}')` : undefined },
      }))
    : DEFAULT_SLIDES;

  const list = products || [];
  const sale = list.filter((p) => p.discount_percent > 0).slice(0, 8);
  const fresh = list.slice(0, 8);

  return (
    <>
      <Carousel slides={slides} />

      <section className="tiles">
        <Link className="tile2" to="/products/kids"><span className="tic">🧸</span>Bolalar uchun</Link>
        <Link className="tile2" to="/products/adults"><span className="tic">👗</span>Kattalar uchun</Link>
        <Link className="tile2" to="/products?sale=1"><span className="tic">🏷️</span>Chegirmalar</Link>
        <Link className="tile2" to="/products"><span className="tic">✨</span>Yangi kelganlar</Link>
        <Link className="tile2" to="/branches"><span className="tic">📍</span>Filiallar</Link>
      </section>

      {error && <p className="msg error">Ma'lumotlarni yuklab bo'lmadi: {error.message}</p>}
      {loading && <SkeletonGrid />}

      {sale.length > 0 && (
        <>
          <div className="sec-head"><h2><Link to="/products?sale=1">Chegirmadagilar</Link></h2></div>
          <div className="grid">{sale.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </>
      )}

      {!loading && (
        <>
          <div className="sec-head"><h2><Link to="/products">Yangi kelganlar</Link></h2></div>
          <div className="grid">
            {fresh.length ? fresh.map((p) => <ProductCard key={p.id} p={p} />) : <p className="empty">Hozircha mahsulot yo'q. Boshqaruv panelidan qo'shing.</p>}
          </div>
        </>
      )}

      <section className="steps">
        <div className="step"><b>1</b><h3>Kiyim tortiladi</h3><p>Har bir kiyim tarozida tortiladi, og'irligi saytda yoziladi.</p></div>
        <div className="step"><b>2</b><h3>Narx hisoblanadi</h3><p>Og'irlik (kg) × 1 kg narxi. Hech qanday yashirin ustama yo'q.</p></div>
        <div className="step"><b>3</b><h3>Yetkazamiz</h3><p>Toshkent bo'ylab tez yetkazib berish yoki filialdan olib ketish.</p></div>
      </section>
    </>
  );
}
