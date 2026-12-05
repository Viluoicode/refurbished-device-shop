export interface Product {
  id: string;
  name: string;
  category: string;
  grade: string;
  battery: number | null;
  price: number;
  stock: number;
  image: string | null;
  description: string;
}

export interface Category { slug: string; name: string }
export interface Grade { code: string; name: string }

export interface Meta {
  categories: Category[];
  grades: Grade[];
}

export interface OrderResult {
  code: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
}

export interface OrderLine {
  product_id: string;
  name: string;
  unit_price: number;
  quantity: number;
}

export interface AdminOrder {
  code: string;
  customer: { name: string; phone: string; email: string; address: string };
  items: OrderLine[];
  shipping_fee: number;
  total: number;
  status: string;
  created_at: string;
}

export class ApiError extends Error {}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(body?.detail ?? 'Có lỗi xảy ra, vui lòng thử lại.');
  }
  return body as T;
}

export const api = {
  meta: () => request<Meta>('/api/meta'),

  products: (params: { q?: string; category?: string; grade?: string; sort?: string } = {}) => {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.category) search.set('category', params.category);
    if (params.grade) search.set('grade', params.grade);
    if (params.sort) search.set('sort', params.sort);
    const qs = search.toString();
    return request<Product[]>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  product: (id: string) => request<Product>(`/api/products/${id}`),

  placeOrder: (customer: { name: string; phone: string; email: string; address: string }, items: { product_id: string; quantity: number }[]) =>
    request<OrderResult>('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer, items }),
    }),

  lookupOrders: (phone: string) =>
    request<{ code: string; total: number; status: string; created_at: string }[]>(
      `/api/orders?phone=${encodeURIComponent(phone)}`,
    ),

  adminOrders: () => request<AdminOrder[]>('/api/admin/orders'),

  overview: () =>
    request<{
      revenue: number;
      order_count: number;
      low_stock: { id: string; name: string; stock: number }[];
    }>('/api/admin/overview'),

  setOrderStatus: (code: string, status: string) =>
    request<{ code: string; status: string }>(`/api/admin/orders/${code}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),

  deleteProduct: (id: string) =>
    request<{ deleted: string }>(`/api/admin/products/${id}`, {
      method: 'DELETE',
    }),

  addProduct: (p: Partial<Product>) =>
    request<{ id: string }>('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    }),

  editProduct: (id: string, p: Partial<Product>) =>
    request<{ id: string }>(`/api/admin/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    }),
};
