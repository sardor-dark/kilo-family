import { useEffect } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, CartProvider, FavoritesProvider, ToastProvider } from './contexts.jsx';
import BottomNav from './components/BottomNav.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import RequireAdmin from './components/RequireAdmin.jsx';

import Home from './pages/Home.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import OrderDone from './pages/OrderDone.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Favorites from './pages/Favorites.jsx';
import Branches from './pages/Branches.jsx';
import Help from './pages/Help.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';

import AdminLayout from './admin/AdminLayout.jsx';
import Dashboard from './admin/Dashboard.jsx';
import AdminProducts from './admin/AdminProducts.jsx';
import ProductForm from './admin/ProductForm.jsx';
import { AdminOrderDetail, AdminOrders } from './admin/AdminOrders.jsx';
import AdminUsers from './admin/AdminUsers.jsx';
import AdminReviews from './admin/AdminReviews.jsx';
import SimpleCrud from './admin/SimpleCrud.jsx';
import { bannersConfig, branchesConfig, categoriesConfig } from './admin/configs.js';

function SiteLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <Header />
      <main className="container">
        <div key={pathname} className="page">
          <Outlet />
        </div>
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          <FavoritesProvider>
            <ScrollToTop />
            <Routes>
              <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="products/new" element={<ProductForm />} />
                <Route path="products/:id" element={<ProductForm />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="orders/:id" element={<AdminOrderDetail />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="reviews" element={<AdminReviews />} />
                <Route path="categories" element={<SimpleCrud key="categories" config={categoriesConfig} />} />
                <Route path="banners" element={<SimpleCrud key="banners" config={bannersConfig} />} />
                <Route path="branches" element={<SimpleCrud key="branches" config={branchesConfig} />} />
              </Route>

              <Route element={<SiteLayout />}>
                <Route index element={<Home />} />
                <Route path="products" element={<Products />} />
                <Route path="products/:section" element={<Products />} />
                <Route path="product/:id" element={<ProductDetail />} />
                <Route path="cart" element={<Cart />} />
                <Route path="order/done" element={<OrderDone />} />
                <Route path="orders" element={<MyOrders />} />
                <Route path="favorites" element={<Favorites />} />
                <Route path="branches" element={<Branches />} />
                <Route path="help" element={<Help />} />
                <Route path="login" element={<Login />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </FavoritesProvider>
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
