import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useCart } from '../CartContext';
import { cartSubtotal, shippingForSubtotal } from '../cart';
import { money } from '../format';

interface FormState {
  name: string;
  phone: string;
  email: string;
  address: string;
}

const EMPTY: FormState = { name: '', phone: '', email: '', address: '' };

const LABELS: Record<keyof FormState, string> = {
  name: 'Họ và tên',
  phone: 'Số điện thoại',
  email: 'Email',
  address: 'Địa chỉ giao hàng',
};

export function Checkout() {
  const navigate = useNavigate();
  const { cart, clear } = useCart();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const subtotal = cartSubtotal(cart);
  const shipping = shippingForSubtotal(subtotal);

  if (cart.length === 0) {
    return (
      <div className="state">
        <h2>Giỏ hàng đang trống</h2>
        <p>Thêm thiết bị trước khi đặt hàng.</p>
      </div>
    );
  }

  const set = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');

    const next: Partial<Record<keyof FormState, string>> = {};
    (Object.keys(LABELS) as (keyof FormState)[]).forEach((field) => {
      if (!form[field].trim()) {
        next[field] = `Vui lòng nhập ${LABELS[field].toLowerCase()}.`;
      }
    });
    if (!next.phone && !/^0\d{9}$/.test(form.phone.trim())) {
      next.phone = 'Số điện thoại phải gồm đúng 10 chữ số, bắt đầu bằng 0 (ví dụ 0901234567).';
    }
    if (!next.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Email không hợp lệ (ví dụ name@domain.com).';
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSaving(true);
    try {
      const result = await api.placeOrder(
        { ...form },
        cart.map((item) => ({ product_id: item.product.id, quantity: item.quantity })),
      );
      clear();
      navigate('/dat-hang-thanh-cong', {
        state: { code: result.code, total: result.total },
      });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Không đặt được hàng, vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1>Đặt hàng</h1>
      <form className="card" onSubmit={submit} noValidate data-testid="checkout-form">
        {(Object.keys(LABELS) as (keyof FormState)[]).map((field) => (
          <div className="field" key={field}>
            <label htmlFor={field}>{LABELS[field]}</label>
            {field === 'address' ? (
              <textarea
                id={field}
                className="input"
                rows={2}
                value={form[field]}
                onChange={(e) => set(field, e.target.value)}
                data-testid={`checkout-${field}`}
              />
            ) : (
              <input
                id={field}
                className="input"
                value={form[field]}
                onChange={(e) => set(field, e.target.value)}
                data-testid={`checkout-${field}`}
              />
            )}
            {errors[field] && <div className="error">{errors[field]}</div>}
          </div>
        ))}

        {serverError && (
          <div className="error" data-testid="checkout-server-error" style={{ marginBottom: 12 }}>
            {serverError}
          </div>
        )}

        <div className="total-row"><span>Tạm tính</span><span className="mono">{money(subtotal)}</span></div>
        <div className="total-row">
          <span>Phí giao hàng</span>
          <span className="mono">{shipping === 0 ? 'Miễn phí' : money(shipping)}</span>
        </div>

        <button className="button mt" type="submit" disabled={saving} data-testid="place-order">
          {saving ? 'Đang đặt hàng…' : 'Đặt hàng'}
        </button>
      </form>
    </div>
  );
}
