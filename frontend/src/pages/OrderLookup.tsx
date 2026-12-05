import { useState } from 'react';
import { api, ApiError } from '../api';
import { Empty, ErrorState, Loading, money } from '../components';

const STATUS_LABEL: Record<string, string> = {
  New: 'Mới',
  Shipping: 'Đang giao',
  Completed: 'Hoàn tất',
  Cancelled: 'Đã hủy',
};

interface LookupOrder {
  code: string;
  total: number;
  status: string;
  created_at: string;
}

export function OrderLookup() {
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState<LookupOrder[] | null>(null);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSearched(true);
    setLoading(true);
    try {
      setOrders(await api.lookupOrders(phone.trim()));
    } catch (err) {
      setOrders(null);
      setError(err instanceof ApiError ? err.message : 'Không tra cứu được, vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Tra cứu đơn hàng</h1>
      <form className="toolbar" onSubmit={search}>
        <input
          className="input"
          placeholder="Số điện thoại đã dùng khi đặt hàng"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          data-testid="lookup-phone"
        />
        <button className="button" type="submit" disabled={loading} data-testid="lookup-submit">
          {loading ? 'Đang tìm…' : 'Tra cứu'}
        </button>
      </form>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setSearched(false)} />
      ) : orders != null && orders.length === 0 ? (
        <Empty title="Không tìm thấy đơn hàng" hint="Kiểm tra lại số điện thoại bạn đã dùng." />
      ) : orders != null ? (
        <div className="card">
          <table data-testid="lookup-results">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Tổng</th>
                <th>Trạng thái</th>
                <th>Ngày đặt</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.code} data-testid={`lookup-row-${o.code}`}>
                  <td className="mono">{o.code}</td>
                  <td className="mono">{money(o.total)}</td>
                  <td>{STATUS_LABEL[o.status] ?? o.status}</td>
                  <td className="muted">{new Date(o.created_at).toLocaleString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
