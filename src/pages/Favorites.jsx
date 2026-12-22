import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import SkeletonGrid from '../components/Skeleton.jsx';
import { useAuth, useFavorites } from '../contexts.jsx';
import { fetchProducts } from '../lib/data.js';
import { useAsync } from '../lib/hooks.js';

export default function Favorites() {
  const { user, ready } = useAuth();
  const { ids } = useFavorites();
  const { data: products, loading } = useAsync(() => fetchProducts(), []);

  if (!ready) return <p className="loading">Yuklanmoqda...</p>;
  if (!user) {
    return (
      <div className="box center">
        <h1>Tanlanganlar</h1>
        <p>Sevimli mahsulotlarni ko'rish uchun akkauntga kiring.</p>
        <Link className="btn" to="/login?next=/favorites">Kirish</Link>
      </div>
    );
  }
  const list = (products || []).filter((p) => ids.has(p.id));
  return (
    <>
      <h1>Tanlanganlar</h1>
      {loading && <SkeletonGrid />}
      <div className="grid">
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
        {!loading && !list.length && <p className="empty">Hali hech narsa tanlamagansiz. Mahsulotdagi ♡ tugmasini bosing.</p>}
      </div>
    </>
  );
}
