import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type Meta, type Product } from '../api';
import { useCart } from '../CartContext';
import { Battery, ErrorState, GradeBadge, Loading } from '../components';
import { money } from '../format';

const GRADE_MEANING: Record<string, string> = {
  A: 'Như mới — gần như không có dấu hiệu sử dụng.',
  B: 'Trầy nhẹ — vài vết xước nhỏ, hoạt động tốt.',
  C: 'Trầy rõ — vết xước thấy rõ, máy vẫn hoạt động.',
  Parts: 'Lấy linh kiện — không dùng được nguyên máy.',
};

export function ProductPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  const load = () => {
    setError('');
    setProduct(null);
    api.product(id).then(setProduct).catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    api.meta().then(setMeta).catch(() => setMeta(null));
    setQuantity(1);
  }, [id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!product) return <Loading />;

  const soldOut = product.stock <= 0;
  const gradeName = meta?.grades.find((g) => g.code === product.grade)?.name ?? product.grade;
  const categoryName = meta?.categories.find((c) => c.slug === product.category)?.name ?? product.category;

  const addToCart = () => {
    add({
      product: { id: product.id, name: product.name, price: product.price, stock: product.stock },
      quantity,
    });
    navigate('/cart');
  };

  return (
    <div className="card" style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 420px) 1fr', gap: 24 }}>
      {product.image ? (
        <img
          src={`/images/${product.image.replace(/^images\//, '')}`}
          alt={product.name}
          style={{ width: '100%', borderRadius: 12, objectFit: 'cover' }}
        />
      ) : (
        <div className="no-image" style={{ borderRadius: 12 }} />
      )}

      <div>
        <div className="muted">{categoryName}</div>
        <h1>{product.name}</h1>
        <div className="price mono" style={{ fontSize: 28, margin: '8px 0' }}>{money(product.price)}</div>

        <p>{product.description}</p>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '12px 0' }}>
          <GradeBadge grade={product.grade} name={gradeName} />
          <span className="muted">{GRADE_MEANING[product.grade]}</span>
        </div>

        {product.battery != null ? (
          <div style={{ margin: '12px 0' }}>
            <div className="muted">Độ pin</div>
            <Battery value={product.battery} />
          </div>
        ) : (
          <div className="muted" style={{ margin: '12px 0' }}>Phụ kiện, không có pin.</div>
        )}

        <div style={{ margin: '12px 0' }}>
          <span className="muted">Trong kho: </span>
          {soldOut ? (
            <b className="sold-out">Hết hàng</b>
          ) : (
            <b>{product.stock} chiếc</b>
          )}
          {product.stock >= 1 && product.stock <= 3 && (
            <span className="badge grade-C" style={{ marginLeft: 8, fontSize: 12, padding: '2px 8px' }}>
              Còn ít hàng
            </span>
          )}
        </div>

        {!soldOut && (
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div className="field" style={{ marginBottom: 0, width: 130 }}>
              <label>Số lượng</label>
              <input
                className="input"
                type="number"
                min={1}
                max={product.stock}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(Number(e.target.value) || 1, product.stock)))}
                data-testid="quantity-input"
              />
            </div>
            <button
              className="button"
              style={{ marginTop: 20 }}
              onClick={addToCart}
              disabled={quantity > product.stock}
              data-testid="add-to-cart"
            >
              Thêm vào giỏ hàng
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
