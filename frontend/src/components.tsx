import { Link } from 'react-router-dom';
import type { Product } from './api';
import { useCart } from './CartContext';
import { GRADE_CLASS, GRADE_COLOR, batteryColor, money } from './format';

export function Header() {
  const { units } = useCart();
  return (
    <header className="site-header">
      <div className="container">
        <Link to="/" className="brand">
          Take <em>Ownership</em>
        </Link>
        <nav className="nav">
          <Link to="/">Cửa hàng</Link>
          <Link to="/admin/products" className="admin">Quản trị</Link>
          <Link to="/cart" className="cart-link" data-testid="cart-link">
            Giỏ hàng · {units}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function GradeBadge({ grade, name }: { grade: string; name?: string }) {
  return (
    <span className={`badge ${GRADE_CLASS[grade] ?? ''}`}>
      {name ?? grade}
    </span>
  );
}

export function Battery({ value }: { value: number | null }) {
  if (value == null) return <span className="muted">Không có pin</span>;
  return (
    <div className="battery">
      <span className="num">{value}%</span>
      <span className="bar">
        <span
          className="fill"
          style={{ width: `${value}%`, background: batteryColor(value) }}
        />
      </span>
    </div>
  );
}

export function ProductCard({ product, gradeName }: { product: Product; gradeName?: string }) {
  const soldOut = product.stock <= 0;
  return (
    <Link to={`/san-pham/${product.id}`} className="card product-card" data-testid={`product-card-${product.id}`}>
      {product.image ? (
        <img src={`/images/${product.image.replace(/^images\//, '')}`} alt={product.name} />
      ) : (
        <div className="no-image" aria-label={product.name} />
      )}
      <div className="body">
        <div className="name">{product.name}</div>
        <GradeBadge grade={product.grade} name={gradeName ?? product.grade} />
        {product.battery != null ? <Battery value={product.battery} /> : <span className="muted">Phụ kiện</span>}
        {soldOut ? (
          <div className="sold-out">Hết hàng</div>
        ) : (
          <div className="price">{money(product.price)}</div>
        )}
      </div>
    </Link>
  );
}

export function Loading({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div className="state" data-testid="loading">
      <div className="spinner" />
      <div>{label}</div>
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="state" data-testid="empty">
      <h2>{title}</h2>
      {hint && <p>{hint}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state" data-testid="error">
      <h2>Không tải được dữ liệu</h2>
      <p>{message}</p>
      {onRetry && (
        <button className="button button-secondary mt" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}

export { GRADE_COLOR, money };
