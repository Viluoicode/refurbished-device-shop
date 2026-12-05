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
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.adminOrders().then(setOrders).catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  return (
    <div>
      <h1>Quản trị — Đơn hàng</h1>
      <nav className="nav" style={{ marginBottom: 16 }}>
        <a href="/admin/products">Thiết bị</a>
      </nav>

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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
