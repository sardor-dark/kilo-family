import { Link } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { useAuth, useCart } from '../contexts.jsx';

// Telefonda pastda doimiy turadigan menyu
export default function BottomNav() {
  const { user, isAdmin } = useAuth();
  const { count } = useCart();
  return (
    <nav className="bottom-nav">
      <Link to="/"><Icon name="home" />Bosh sahifa</Link>
      <Link to="/products"><Icon name="grid" />Katalog</Link>
      <Link to="/cart"><Icon name="bag" />Savat{count > 0 && <em className="badge" key={count}>{count}</em>}</Link>
      <Link to="/favorites"><Icon name="heart" />Saralangan</Link>
      {user ? (
        <Link to={isAdmin ? '/admin' : '/orders'}><Icon name="user" />{isAdmin ? 'Panel' : 'Profil'}</Link>
      ) : (
        <Link to="/login"><Icon name="user" />Kirish</Link>
      )}
    </nav>
  );
}
