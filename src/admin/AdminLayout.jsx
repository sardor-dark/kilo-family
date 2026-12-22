import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts.jsx';

const cls = ({ isActive }) => (isActive ? 'on' : '');

export default function AdminLayout() {
  const { signOut, profile } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <div className="panel-root">
      <aside className="side">
        <div className="brand"><img src="/logo-sm.jpg" alt="" /><b>Kilo</b> Family<small>Boshqaruv paneli</small></div>
        <nav>
          <NavLink to="/admin" end className={cls}>📊 Boshqaruv</NavLink>
          <NavLink to="/admin/products" className={cls}>👕 Mahsulotlar</NavLink>
          <NavLink to="/admin/orders" className={cls}>📦 Buyurtmalar</NavLink>
          <NavLink to="/admin/users" className={cls}>👥 Foydalanuvchilar</NavLink>
          <NavLink to="/admin/reviews" className={cls}>💬 Izohlar</NavLink>
          <span className="sep">Sozlamalar</span>
          <NavLink to="/admin/categories" className={cls}>🗂 Kategoriyalar</NavLink>
          <NavLink to="/admin/banners" className={cls}>🖼 Bannerlar</NavLink>
          <NavLink to="/admin/branches" className={cls}>📍 Filiallar</NavLink>
        </nav>
        <div className="side-bottom">
          <Link to="/">← Saytni ko'rish</Link>
          <button onClick={async () => { await signOut(); navigate('/'); }}>Chiqish ({profile?.full_name || profile?.email})</button>
        </div>
      </aside>
      <main className="content">
        <div key={pathname} className="page">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
