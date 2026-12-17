import { Link, Navigate, useLocation } from 'react-router-dom';
import { som } from '../lib/format.js';

export default function OrderDone() {
  const { state } = useLocation();
  if (!state?.id) return <Navigate to="/" replace />;
  return (
    <div className="box center">
      <h1>Rahmat! Buyurtma #{state.id} qabul qilindi</h1>
      <p>Tez orada siz bilan {state.phone} raqami orqali bog'lanamiz.</p>
      <p>Jami: <b>{som(state.total)} so'm</b></p>
      <Link className="btn" to="/">Bosh sahifaga</Link>
    </div>
  );
}
