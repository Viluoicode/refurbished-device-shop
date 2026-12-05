import { useCallback, useEffect, useState } from 'react';
import { api, type AdminOrder } from '../api';
import { ErrorState, Loading, money } from '../components';
const STATUS_LABEL: Record<string, string> = {
  New: 'Mới',
  Shipping: 'Đang giao',
  Completed: 'Hoàn tất',
  Cancelled: 'Đã hủy',
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN');
  } catch {
    return iso;
  }
}

export function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof api.overview>> | null>(null);
  const [error, setError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [busyCode, setBusyCode] = useState('');

  const load = useCallback(() => {
    setError('');
    api.adminOrders().then(setOrders).catch((e) => setError(e.message));
    api.overview().then(setOverview).catch(() => setOverview(null));
  }, []);

  useEffect(load, [load]);

  const changeStatus = async (code: string, status: string) => {
    setBusyCode(code);
    setStatusError('');
    try {
      await api.setOrderStatus(code, status);
      load();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Không cập nhật được trạng thái.');
      load();
    } finally {
      setBusyCode('');
    }
  };

  return (
    <div>
      <h1>Quản trị — Đơn hàng</h1>
      <nav className="nav" style={{ marginBottom: 16 }}>
        <a href="/admin/products">Thiết bị</a>
      </nav>

      {overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }} data-testid="overview">
          <div className="card">
            <div className="muted">Doanh thu (chưa hủy, đã gồm phí giao)</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700 }}>{money(overview.revenue)}</div>
          </div>
          <div className="card">
            <div className="muted">Số đơn hàng</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700 }}>{overview.order_count}</div>
          </div>
          <div className="card">
            <div className="muted">Thiết bị sắp hết (kho ≤ 3)</div>
            <div style={{ fontSize: 14 }}>
              {overview.low_stock.length === 0
                ? 'Không có'
                : overview.low_stock.map((d) => (
                    <span key={d.id} style={{ display: 'block' }}>
                      {d.name} — còn {d.stock}
                    </span>
                  ))}
            </div>
          </div>
        </div>
      )}

      {statusError && <div className="error" data-testid="status-error" style={{ marginBottom: 10 }}>{statusError}</div>}
      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : orders == null ? (
        <Loading />
      ) : orders.length === 0 ? (
        <div className="state" data-testid="orders-empty">
          <h2>Chưa có đơn hàng nào</h2>
        </div>
      ) : (
        <div className="card">
          <table data-testid="admin-orders-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Khách hàng</th>
                <th>Thiết bị</th>
                <th>Tổng</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Đổi trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.code} data-testid={`admin-order-${order.code}`}>
                  <td className="mono">{order.code}</td>
                  <td>
                    <div>{order.customer.name}</div>
                    <div className="muted" style={{ fontSize: 13 }}>{order.customer.phone}</div>
                  </td>
                  <td>
                    {order.items.map((line) => (
                      <div key={line.product_id} style={{ fontSize: 13 }}>
                        {line.quantity} × {line.name}
                      </div>
                    ))}
                  </td>
                  <td className="mono">{money(order.total)}</td>
                  <td>{STATUS_LABEL[order.status] ?? order.status}</td>
                  <td className="muted" style={{ fontSize: 13 }}>{formatDate(order.created_at)}</td>
                  <td>
                    <select
                      className="input"
                      value={order.status}
                      disabled={busyCode === order.code}
                      onChange={(e) => changeStatus(order.code, e.target.value)}
                      data-testid={`status-select-${order.code}`}
                    >
                      <option value="New">Mới</option>
                      <option value="Shipping">Đang giao</option>
                      <option value="Completed">Hoàn tất</option>
                      <option value="Cancelled">Đã hủy</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
