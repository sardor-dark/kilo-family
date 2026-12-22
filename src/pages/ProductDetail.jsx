import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth, useCart, useFavorites, useToast } from '../contexts.jsx';
import { supabase } from '../supabaseClient';
import { fetchProduct, unwrap } from '../lib/data.js';
import { fmtDate, kg, som, stars } from '../lib/format.js';
import { useAsync } from '../lib/hooks.js';
import { hasRange, productBase, productFinal, sortedImages, variantBase, variantFinal } from '../lib/pricing.js';
import NotFound from './NotFound.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, profile, isAdmin } = useAuth();
  const cart = useCart();
  const { ids, toggle } = useFavorites();

  const { data: product, loading } = useAsync(() => fetchProduct(id), [id]);
  const { data: reviews, reload: reloadReviews } = useAsync(
    async () => unwrap(await supabase.from('reviews').select('*').eq('product_id', id).order('created_at', { ascending: false })),
    [id]
  );

  const [variantId, setVariantId] = useState(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');

  const mine = user ? (reviews || []).find((r) => r.user_id === user.id) : null;

  useEffect(() => {
    setVariantId(null);
    setImgIdx(0);
  }, [id]);

  useEffect(() => {
    if (mine) {
      setRating(mine.rating);
      setText(mine.text);
    }
  }, [mine?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <p className="loading">Yuklanmoqda...</p>;
  if (!product) return <NotFound />;

  const images = sortedImages(product);
  const v = product.variants.find((x) => x.id === variantId);
  const byWeight = product.pricing_type === 'weight';
  const visible = (reviews || []).filter((r) => r.is_visible);
  const avg = visible.length ? visible.reduce((s, r) => s + r.rating, 0) / visible.length : 0;
  const isFav = ids.has(product.id);

  const priceNow = v ? variantFinal(product, v) : productFinal(product);
  const priceOld = v ? variantBase(product, v) : productBase(product);

  const addToCart = () => {
    if (!v) return toast("Avval o'lchamni tanlang", 'error');
    if (!cart.add(v.id, v.stock)) return toast('Omborda bu o\'lchamdan boshqa qolmagan', 'error');
    toast("Savatga qo'shildi");
    navigate('/cart');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (clean.length < 3) return toast('Izoh juda qisqa', 'error');
    const author = profile?.full_name || user.user_metadata?.full_name || 'Mijoz';
    const res = mine
      ? await supabase.from('reviews').update({ rating, text: clean, author_name: author }).eq('id', mine.id)
      : await supabase.from('reviews').insert({ product_id: Number(id), user_id: user.id, rating, text: clean, author_name: author });
    if (res.error) return toast(res.error.message, 'error');
    toast(mine ? 'Izohingiz yangilandi' : "Izohingiz qo'shildi");
    reloadReviews();
  };

  const deleteReview = async (rid) => {
    const { error } = await supabase.from('reviews').delete().eq('id', rid);
    if (error) return toast(error.message, 'error');
    if (mine && mine.id === rid) setText('');
    toast("Izoh o'chirildi");
    reloadReviews();
  };

  return (
    <>
      <div className="detail">
        <div>
          {images.length ? (
            <>
              <img key={imgIdx} className="main-img" src={images[Math.min(imgIdx, images.length - 1)].url} alt={product.name} />
              {images.length > 1 && (
                <div className="thumbs">
                  {images.map((im, k) => (
                    <img key={im.id} src={im.url} alt="" className={k === imgIdx ? 'on' : ''} onClick={() => setImgIdx(k)} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="noimg">Kilo Family</div>
          )}
        </div>

        <div>
          <h1>{product.name}</h1>
          {isAdmin && <p><Link className="staff-edit" to={`/admin/products/${product.id}`}>✎ Tahrirlash (admin)</Link>{!product.is_active && ' · sotuvda emas'}</p>}
          {visible.length > 0 && (
            <p className="rating"><span className="stars">{stars(avg)}</span> {avg.toFixed(1)} <a href="#reviews">({visible.length} izoh)</a></p>
          )}
          <p className="price big" key={variantId || 'all'}>
            {!v && hasRange(product) && 'dan '}
            {som(priceNow)} so'm
            {product.discount_percent > 0 && (<> <s>{som(priceOld)}</s> <span className="sale-inline">-{product.discount_percent}%</span></>)}
          </p>

          {byWeight && (
            <div className="weightbox">
              Narx kiyim og'irligiga qarab hisoblanadi: <b>1 kg = {som(product.price_per_kg)} so'm</b>
              <div className="winfo" key={variantId || 'none'}>
                {v ? `Bu kiyim og'irligi: ${kg(v.weight_grams)}. Narxi: ${som(priceNow)} so'm` : "O'lchamni tanlang: og'irligi va aniq narxi shu yerda ko'rinadi."}
              </div>
            </div>
          )}

          <p style={{ whiteSpace: 'pre-line' }}>{product.description}</p>

          <div className="sizes">
            {product.variants.length === 0 && <p>Hozircha mavjud emas.</p>}
            {product.variants.map((x) => (
              <label key={x.id} className={'size' + (x.stock === 0 ? ' disabled' : '')}>
                <input type="radio" name="variant" checked={variantId === x.id} disabled={x.stock === 0} onChange={() => setVariantId(x.id)} />
                <span>{x.size} {x.color}{byWeight && <small> ({kg(x.weight_grams)})</small>}</span>
              </label>
            ))}
          </div>

          <button className="btn" onClick={addToCart}>Savatga qo'shish</button>{' '}
          <button className="btn btn-outline" onClick={() => toggle(product.id)}>{isFav ? "♥ Tanlanganlardan olib tashlash" : "♡ Tanlanganlarga qo'shish"}</button>
        </div>
      </div>

      <section id="reviews" className="reviews">
        <h2>Izohlar ({visible.length})</h2>

        {user ? (
          <form className="form review-form" onSubmit={submitReview}>
            <label>Bahoyingiz{' '}
              <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
              </select>
            </label>
            <textarea rows="3" maxLength="1000" value={text} onChange={(e) => setText(e.target.value)} placeholder="Fikringizni yozing..." required />
            <button className="btn">{mine ? 'Izohni yangilash' : 'Izoh qoldirish'}</button>
          </form>
        ) : (
          <p className="box"><Link to={`/login?next=/product/${id}`}>Kiring</Link> yoki <Link to={`/login?mode=signup&next=/product/${id}`}>ro'yxatdan o'ting</Link>, izoh qoldirish uchun.</p>
        )}

        {(reviews || []).map((r) => (
          <div className="review" key={r.id}>
            <div className="review-head">
              <b>{r.author_name || 'Mijoz'}</b> <span className="stars">{stars(r.rating)}</span> <small>{fmtDate(r.created_at)}</small>
              {!r.is_visible && <small> · yashirin</small>}
            </div>
            <p style={{ whiteSpace: 'pre-line' }}>{r.text}</p>
            {(isAdmin || (user && r.user_id === user.id)) && (
              <button className="link-btn small" onClick={() => deleteReview(r.id)}>O'chirish</button>
            )}
          </div>
        ))}
        {!reviews?.length && <p className="empty">Hali izoh yo'q. Birinchi bo'ling!</p>}
      </section>
    </>
  );
}
