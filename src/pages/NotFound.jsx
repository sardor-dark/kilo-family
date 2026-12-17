import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="box center">
      <h1>Sahifa topilmadi</h1>
      <p>Siz izlagan sahifa mavjud emas.</p>
      <Link className="btn" to="/">Bosh sahifaga</Link>
    </div>
  );
}
