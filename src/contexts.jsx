import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

/* ---------------- Xabarlar (toast) ---------------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const toast = useCallback((msg, type = 'success') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, msg, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toast-wrap">
        {list.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- Kirish / foydalanuvchi ---------------- */
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined); // undefined = hali yuklanmagan
  const [profile, setProfile] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = session?.user?.id;
  const sessionLoaded = session !== undefined;

  const loadProfile = useCallback(async () => {
    if (!uid) return setProfile(null);
    const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    setProfile(data || null);
  }, [uid]);

  useEffect(() => {
    if (!sessionLoaded) return;
    if (!uid) {
      setProfile(null);
      return;
    }
    setProfile(undefined);
    loadProfile();
  }, [uid, sessionLoaded, loadProfile]);

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    isAdmin: Boolean(profile?.is_admin),
    ready: sessionLoaded && (!uid || profile !== undefined),
    refreshProfile: loadProfile,
    signUp: (email, password, fullName) =>
      supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } }),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signInGoogle: (next = '/') =>
      supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + next } }),
    signOut: () => supabase.auth.signOut(),
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/* ---------------- Savat (brauzerda saqlanadi) ---------------- */
const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);
const CART_KEY = 'kf_cart_v1';

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart); // [{ variantId, qty }]

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* brauzer saqlashga ruxsat bermasa, e'tiborsiz */
    }
  }, [items]);

  const qtyOf = (variantId) => items.find((i) => i.variantId === variantId)?.qty || 0;

  const add = (variantId, max) => {
    const cur = qtyOf(variantId);
    if (cur + 1 > max) return false;
    setItems(
      cur ? items.map((i) => (i.variantId === variantId ? { ...i, qty: cur + 1 } : i)) : [...items, { variantId, qty: 1 }]
    );
    return true;
  };
  const setQty = (variantId, qty) =>
    setItems(qty <= 0 ? items.filter((i) => i.variantId !== variantId) : items.map((i) => (i.variantId === variantId ? { ...i, qty } : i)));
  const remove = (variantId) => setItems(items.filter((i) => i.variantId !== variantId));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return <CartCtx.Provider value={{ items, count, qtyOf, add, setQty, remove, clear }}>{children}</CartCtx.Provider>;
}

/* ---------------- Sevimlilar ---------------- */
const FavCtx = createContext(null);
export const useFavorites = () => useContext(FavCtx);

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [ids, setIds] = useState(new Set());

  useEffect(() => {
    if (!user) {
      setIds(new Set());
      return;
    }
    supabase
      .from('favorites')
      .select('product_id')
      .then(({ data }) => setIds(new Set((data || []).map((r) => r.product_id))));
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (productId) => {
    if (!user) {
      navigate('/login?next=' + encodeURIComponent(location.pathname + location.search));
      return;
    }
    const had = ids.has(productId);
    const next = new Set(ids);
    if (had) next.delete(productId);
    else next.add(productId);
    setIds(next);
    const res = had
      ? await supabase.from('favorites').delete().eq('user_id', user.id).eq('product_id', productId)
      : await supabase.from('favorites').insert({ user_id: user.id, product_id: productId });
    if (res.error) {
      setIds(ids);
      toast(res.error.message, 'error');
    }
  };

  return <FavCtx.Provider value={{ ids, toggle }}>{children}</FavCtx.Provider>;
}
