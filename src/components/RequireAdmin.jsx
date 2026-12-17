import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts.jsx';

// Faqat adminlar kira oladigan sahifalarni himoyalaydi
export default function RequireAdmin({ children }) {
  const { user, isAdmin, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <p className="loading">Yuklanmoqda...</p>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (!isAdmin) {
    return (
      <div className="auth-card">
        <h1>Ruxsat yo'q</h1>
        <p>Bu bo'lim faqat administratorlar uchun.</p>
        <p className="auth-links"><Link to="/">← Bosh sahifaga</Link></p>
      </div>
    );
  }
  return children;
}
