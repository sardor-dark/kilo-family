import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, useToast } from '../contexts.jsx';

function tr(msg = '') {
  if (msg.includes('Invalid login credentials')) return "Email yoki parol noto'g'ri";
  if (msg.includes('already registered')) return 'Bu email bilan akkaunt allaqachon bor';
  if (msg.includes('at least 6')) return 'Parol kamida 6 ta belgidan iborat bo\'lsin';
  if (msg.includes('Email not confirmed')) return 'Avval emailingizni tasdiqlang (xatni tekshiring)';
  if (msg.includes('provider is not enabled') || msg.includes('Unsupported provider')) return 'Google orqali kirish hali sozlanmagan (README ga qarang)';
  return msg;
}

export default function Login() {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, signIn, signUp, signInGoogle } = useAuth();
  const [mode, setMode] = useState(sp.get('mode') === 'signup' ? 'signup' : 'login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const next = sp.get('next') || '/';

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await signUp(f.email.trim(), f.password, f.name.trim());
        if (error) throw error;
        if (!data.session) setSent(true); // email tasdiqlash yoqilgan bo'lsa
      } else {
        const { error } = await signIn(f.email.trim(), f.password);
        if (error) throw error;
      }
    } catch (err) {
      toast(tr(err.message), 'error');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const { error } = await signInGoogle(next);
    if (error) toast(tr(error.message), 'error');
  };

  if (sent) {
    return (
      <div className="auth-card">
        <h1>Emailingizni tekshiring</h1>
        <p>Tasdiqlash havolasi <b>{f.email}</b> manziliga yuborildi. Havolani bosing, so'ng saytga kira olasiz. Xat kelmasa, "Spam" papkasini ham ko'ring.</p>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <img className="auth-logo" src="/logo-sm.jpg" alt="Kilo Family" />
      <h1>{mode === 'signup' ? 'Akkaunt yaratish' : 'Kirish'}</h1>
      <button type="button" className="google-btn" onClick={google}><span className="g">G</span> Google orqali davom etish</button>
      <div className="or"><span>yoki</span></div>
      <form className="form" onSubmit={submit}>
        {mode === 'signup' && (
          <input placeholder="Ismingiz" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
        )}
        <input type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        <input type="password" placeholder="Parol (kamida 6 ta belgi)" minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        <button className="btn" disabled={busy}>{busy ? 'Kuting...' : mode === 'signup' ? "Ro'yxatdan o'tish" : 'Kirish'}</button>
      </form>
      <p className="auth-links">
        {mode === 'signup' ? (
          <>Akkauntingiz bormi? <a href="#" onClick={(e) => { e.preventDefault(); setMode('login'); }}>Kiring</a></>
        ) : (
          <>Akkaunt yo'qmi? <a href="#" onClick={(e) => { e.preventDefault(); setMode('signup'); }}>Ro'yxatdan o'ting</a></>
        )}
        <br /><Link to="/">← Bosh sahifaga</Link>
      </p>
    </div>
  );
}
