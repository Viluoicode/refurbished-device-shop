import { Route, Routes } from 'react-router-dom';
import { Header } from './components';
import { AdminOrders } from './pages/AdminOrders';
import { AdminProducts } from './pages/AdminProducts';
import { Cart } from './pages/Cart';
import { Checkout } from './pages/Checkout';
import { Confirmation } from './pages/Confirmation';
import { OrderLookup } from './pages/OrderLookup';
import { Home } from './pages/Home';
import { ProductPage } from './pages/ProductPage';

export function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/san-pham/:id" element={<ProductPage />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/tra-cuu" element={<OrderLookup />} />
          <Route path="/thanh-toan" element={<Checkout />} />
          <Route path="/dat-hang-thanh-cong" element={<Confirmation />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
        </Routes>
      </main>
      <footer className="footer">
        Take Ownership — Thiết bị cũ đã kiểm định, pin rõ ràng.
      </footer>
    </>
  );
}
