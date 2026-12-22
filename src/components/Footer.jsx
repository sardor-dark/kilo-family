import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="logo"><img className="logo-img" src="/logo-sm.jpg" alt="" width="46" height="46" /><span><b>Kilo</b> Family</span></div>
          <p>Butun oila uchun kiyim. Narx og'irlik bo'yicha.</p>
        </div>
        <div>
          <h4>Sahifalar</h4>
          <Link to="/products">Barcha mahsulotlar</Link>
          <Link to="/branches">Filiallar</Link>
          <Link to="/help">Yordam</Link>
        </div>
        <div>
          <h4>Aloqa</h4>
          <Link to="/help">Biz bilan bog'lanish</Link>
        </div>
      </div>
      <div className="container copy">© Kilo Family</div>
    </footer>
  );
}
