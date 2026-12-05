import { Link, useLocation } from 'react-router-dom';
import { money } from '../format';

export function Confirmation() {
  const { state } = useLocation();
  const result = state as { code: string; total: number } | null;

  if (!result) {
    return (
      <div className="state">
        <h2>Không có đơn hàng để hiển thị</h2>
        <p>Đơn hàng của bạn đã được xử lý hoặc chưa tạo.</p>
        <Link to="/" className="button mt" style={{ display: 'inline-flex' }}>Về cửa hàng</Link>
      </div>
    );
  }

  return (
    <div className="card state" data-testid="confirmation">
      <h2>Đặt hàng thành công</h2>
      <p>Cảm ơn bạn. Chúng tôi sẽ liên hệ để giao hàng.</p>
      <p>
        Mã đơn hàng: <b className="mono" data-testid="order-code">{result.code}</b>
      </p>
      <p style={{ fontSize: 22, fontWeight: 700 }} className="mono" data-testid="order-total">
        {money(result.total)}
      </p>
      <Link to="/" className="button" style={{ display: 'inline-flex' }}>Tiếp tục mua sắm</Link>
    </div>
  );
}
