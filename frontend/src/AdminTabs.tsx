import { Link, useLocation } from 'react-router-dom';

export function AdminTabs() {
  const { pathname } = useLocation();
  return (
    <div className="tabs">
      <Link to="/admin/products" className={pathname.startsWith('/admin/products') ? 'active' : ''}>
        Thiết bị
      </Link>
      <Link to="/admin/orders" className={pathname.startsWith('/admin/orders') ? 'active' : ''}>
        Đơn hàng
      </Link>
    </div>
  );
}
