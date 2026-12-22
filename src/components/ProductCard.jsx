import { Link } from 'react-router-dom';
import { useInView } from '../lib/useInView.js';
import { useFavorites } from '../contexts.jsx';
import { som } from '../lib/format.js';
import { hasRange, isNew, mainImage, productBase, productFinal } from '../lib/pricing.js';

export default function ProductCard({ p }) {
  const { ids, toggle } = useFavorites();
  const img = mainImage(p);
  const on = ids.has(p.id);
  const [ref, seen] = useInView();
  return (
    <div ref={ref} className={'card reveal' + (seen ? ' in' : '')}>
      <Link className="card-link" to={`/product/${p.id}`}>
        <div className="thumb">
          {img ? <img src={img} alt={p.name} loading="lazy" /> : <div className="noimg">Kilo Family</div>}
          {p.discount_percent > 0 ? (
            <span className="sale">-{p.discount_percent}%</span>
          ) : isNew(p) ? (
            <span className="new">Yangi</span>
          ) : null}
        </div>
        <h3>{p.name}</h3>
        <p className="price">
          {hasRange(p) && 'dan '}
          {som(productFinal(p))} so'm {p.discount_percent > 0 && <s>{som(productBase(p))}</s>}
        </p>
        {p.pricing_type === 'weight' && <p className="perkg">1 kg = {som(p.price_per_kg)} so'm</p>}
      </Link>
      <button className={`heart heart-form ${on ? 'on' : ''}`} onClick={() => toggle(p.id)} aria-label="Tanlanganlarga qo'shish">
        {on ? '♥' : '♡'}
      </button>
    </div>
  );
}
