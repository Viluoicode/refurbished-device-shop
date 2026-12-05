import { useCallback, useEffect, useState } from 'react';
import { api, type Meta, type Product } from '../api';
import { Battery, ErrorState, GradeBadge, Loading, money } from '../components';

interface FormState {
  id?: string;
  name: string;
  category: string;
  grade: string;
  battery: string;
  price: string;
  stock: string;
  image: string;
  description: string;
}

const EMPTY: FormState = {
  name: '', category: '', grade: '', battery: '', price: '', stock: '', image: '', description: '',
};

const SEED_IMAGES = [
  'images/airpods-pro.jpg',
  'images/dell-xps-13.jpg',
  'images/fairphone-4.jpg',
  'images/galaxy-tab-s8-ultra.jpg',
  'images/iphone-13-pro.jpg',
  'images/ipad-9th-generation.jpg',
  'images/macbook-air-m1.jpg',
  'images/pixel-6.jpg',
  'images/thinkpad-t14.jpg',
  'images/usb-c-charger-20w.jpg',
];

export function AdminProducts() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState<FormState>(EMPTY);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError('');
    api.products().then(setProducts).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    api.meta().then(setMeta).catch(() => setMeta(null));
  }, [load]);

  const editing = Boolean(form.id);

  const set = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const startEdit = (p: Product) => {
    setFormError('');
    setForm({
      id: p.id,
      name: p.name,
      category: p.category,
      grade: p.grade,
      battery: p.battery == null ? '' : String(p.battery),
      price: String(p.price),
      stock: String(p.stock),
      image: p.image ?? '',
      description: p.description,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      name: form.name.trim(),
      category: form.category,
      grade: form.grade,
      battery: form.battery === '' ? null : Number(form.battery),
      price: Number(form.price),
      stock: Number(form.stock),
      image: form.image.trim() || null,
      description: form.description,
    };

    setSaving(true);
    try {
      if (editing) {
        await api.editProduct(form.id!, payload);
      } else {
        await api.addProduct(payload);
      }
      setForm(EMPTY);
      load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không lưu được thiết bị.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: Product) => {
    if (!window.confirm(`Xóa "${p.name}" khỏi cửa hàng?`)) return;
    try {
      await api.deleteProduct(p.id);
      load();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Không xóa được thiết bị.');
    }
  };

  return (
    <div>
      <h1>Quản trị — Thiết bị</h1>
      <nav className="nav" style={{ marginBottom: 16 }}>
        <a href="/admin/orders">Đơn hàng</a>
      </nav>

      <form className="card" onSubmit={submit} data-testid="product-form">
        <h2>{editing ? `Sửa thiết bị (${form.id})` : 'Thêm thiết bị'}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
          <div className="field">
            <label>Tên</label>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} data-testid="form-name" />
          </div>
          <div className="field">
            <label>Danh mục</label>
            <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)} data-testid="form-category">
              <option value="">— Chọn —</option>
              {meta?.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Cấp độ</label>
            <select className="input" value={form.grade} onChange={(e) => set('grade', e.target.value)} data-testid="form-grade">
              <option value="">— Chọn —</option>
              {meta?.grades.map((g) => <option key={g.code} value={g.code}>{g.code} — {g.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Pin (%)</label>
            <input className="input" type="number" min={0} max={100} value={form.battery} onChange={(e) => set('battery', e.target.value)} disabled={form.category === 'phu-kien'} data-testid="form-battery" />
          </div>
          <div className="field">
            <label>Giá (₫)</label>
            <input className="input" type="number" min={0} value={form.price} onChange={(e) => set('price', e.target.value)} data-testid="form-price" />
          </div>
          <div className="field">
            <label>Số lượng trong kho</label>
            <input className="input" type="number" min={0} value={form.stock} onChange={(e) => set('stock', e.target.value)} data-testid="form-stock" />
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Ảnh (để trống nếu không có)</label>
            <select className="input" value={form.image} onChange={(e) => set('image', e.target.value)} data-testid="form-image">
              <option value="">Không có ảnh</option>
              {SEED_IMAGES.map((img) => <option key={img} value={img}>{img}</option>)}
            </select>
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label>Mô tả</label>
            <textarea className="input" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
        </div>

        {formError && <div className="error" data-testid="form-error">{formError}</div>}

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="button" type="submit" disabled={saving} data-testid="form-submit">
            {saving ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Thêm thiết bị'}
          </button>
          {editing && (
            <button className="button button-secondary" type="button" onClick={() => setForm(EMPTY)} disabled={saving}>
              Hủy sửa
            </button>
          )}
        </div>
      </form>

      <div className="card mt">
        {error ? (
          <ErrorState message={error} onRetry={load} />
        ) : products == null ? (
          <Loading />
        ) : (
          <table data-testid="admin-products-table">
            <thead>
              <tr>
                <th>Tên</th>
                <th>Cấp độ</th>
                <th>Pin</th>
                <th>Giá</th>
                <th>Kho</th>
                <th></th>              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} data-testid={`admin-product-${p.id}`}>
                  <td>{p.name}</td>
                  <td><GradeBadge grade={p.grade} name={p.grade} /></td>
                  <td>{p.battery != null ? <Battery value={p.battery} /> : <span className="muted">—</span>}</td>
                  <td className="mono">{money(p.price)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="button button-secondary" onClick={() => startEdit(p)} data-testid={`admin-edit-${p.id}`}>
                        Sửa
                      </button>
                      <button className="button button-danger" onClick={() => remove(p)} data-testid={`admin-delete-${p.id}`}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
