import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, Sprite } from './Icon.jsx';
import { useAuth, useCart } from '../contexts.jsx';
import { fetchCategories } from '../lib/data.js';
import { useAsync } from '../lib/hooks.js';

export default function Header() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const { data: cats } = useAsync(fetchCategories, []);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const kids = (cats || []).filter((c) => c.section === 'kids');
  const adults = (cats || []).filter((c) => c.section === 'adults');

  const onSearch = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : '/products');
  };

  const onLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <>
      <Sprite />
      <div className="topbar2">
        <div className="container">
          <div className="row">
            <span><Icon name="pin" /> Toshkent</span>
            <Link to="/branches">Filiallar</Link>
          </div>
          <div className="row">
            <Link to="/help">Savol-javob</Link>
            {user && <Link to="/orders">Buyurtmalarim</Link>}
            {isAdmin && <Link to="/admin" className="staff-link">⚙ Boshqaruv paneli</Link>}
            {user && <button className="link-btn" onClick={onLogout}>Chiqish</button>}
          </div>
        </div>
      </div>

      <header className={'header' + (scrolled ? ' scrolled' : '')}>
        <div className="container header-row">
          <Link to="/" className="logo"><img className="logo-img" src="/logo-sm.jpg" alt="" width="46" height="46" /><span><b>Kilo</b> Family</span></Link>

          <div className="catalog-wrap" ref={menuRef}>
            <button className="catalog-btn" type="button" onClick={() => setOpen(!open)}>
              <Icon name="grid" /> Katalog
            </button>
            {open && (
              <div className="catalog-menu" onClick={() => setOpen(false)}>
                <div>
                  <h4><Link to="/products/kids">Bolalar uchun</Link></h4>
                  {kids.map((c) => <Link key={c.id} to={`/products/kids?category=${c.id}`}>{c.name}</Link>)}
                </div>
                <div>
                  <h4><Link to="/products/adults">Kattalar uchun</Link></h4>
                  {adults.map((c) => <Link key={c.id} to={`/products/adults?category=${c.id}`}>{c.name}</Link>)}
                </div>
              </div>
            )}
          </div>

          <form className="search" onSubmit={onSearch}>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahsulotlar va turkumlar izlash" aria-label="Qidirish" />
            <button type="submit" aria-label="Qidirish"><Icon name="search" /></button>
          </form>

          <div className="actions">
            {user ? (
              <Link className="act" to="/orders"><Icon name="user" /><span>{profile?.full_name?.split(' ')[0] || 'Profil'}</span></Link>
            ) : (
              <Link className="act" to="/login"><Icon name="user" /><span>Kirish</span></Link>
            )}
            <Link className="act" to="/favorites"><Icon name="heart" /><span>Saralangan</span></Link>
            <Link className="act" to="/cart">
              <Icon name="bag" /><span>Savat</span>
              {count > 0 && <em className="badge" key={count}>{count}</em>}
            </Link>
          </div>
        </div>

        <div className="catstrip">
          <div className="container">
            <Link to="/products?sale=1" className="hot"><span className="e">🏷️</span> Chegirmalar</Link>
            <Link to="/products/kids"><span className="e">🧸</span> Bolalar uchun</Link>
            <Link to="/products/adults"><span className="e">👗</span> Kattalar uchun</Link>
            <Link to="/products?sort=cheap"><span className="e">⚖️</span> Og'irlik bo'yicha narx</Link>
            <Link to="/branches"><span className="e">📍</span> Filiallar</Link>
            <Link to="/help"><span className="e">💬</span> Yordam</Link>
          </div>
        </div>
      </header>
    </>
  );
}
