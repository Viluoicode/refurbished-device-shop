import { Link } from 'react-router-dom';
import { useCart } from '../CartContext';
import { cartSubtotal, shippingForSubtotal } from '../cart';
import { money } from '../format';

export function Cart() {
  const { cart, setQuantity, remove } = useCart();
  const subtotal = cartSubtotal(cart);
  const shipping = shippingForSubtotal(subtotal);
  const total = subtotal + shipping;

  if (cart.length === 0) {
    return (
      <div className="state" data-testid="cart-empty">
        <h2>Giỏ hàng đang trống</h2>
        <p>Hãy chọn một thiết bị trong cửa hàng.</p>
        <Link to="/" className="button mt" style={{ display: 'inline-flex' }}>Xem thiết bị</Link>
      </div>
    );
  }

  return (
    <div>
      <h1>Giỏ hàng</h1>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Thiết bị</th>
              <th>Giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {cart.map((item) => (
              <tr key={item.product.id} data-testid={`cart-row-${item.product.id}`}>
                <td>{item.product.name}</td>
                <td className="mono">{money(item.product.price)}</td>
                <td>
                  <input
                    className="input"
                    style={{ width: 90 }}
                    type="number"
                    min={1}
                    max={item.product.stock}
                    value={item.quantity}
                    onChange={(e) =>
                      setQuantity(item.product.id, Number(e.target.value))
                    }
                    data-testid={`cart-qty-${item.product.id}`}
                  />
                </td>
                <td className="mono">{money(item.product.price * item.quantity)}</td>
                <td>
                  <button
                    className="button button-danger"
                    onClick={() => remove(item.product.id)}
                    data-testid={`cart-remove-${item.product.id}`}
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card mt">
        <div className="total-row"><span>Tạm tính</span><span className="mono">{money(subtotal)}</span></div>
        <div className="total-row"><span>Phí giao hàng</span><span className="mono">{shipping === 0 ? 'Miễn phí' : money(shipping)}</span></div>
        <div className="total-row big"><span>Tổng cộng</span><span className="mono" data-testid="cart-total">{money(total)}</span></div>
        <div style={{ textAlign: 'right', marginTop: 12 }}>
          <Link to="/thanh-toan" className="button" data-testid="go-checkout">Tiến hành đặt hàng</Link>
        </div>
      </div>
    </div>
  );
}
