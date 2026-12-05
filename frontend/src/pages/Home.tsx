import { useEffect, useState } from 'react';
import { api, type Meta, type Product } from '../api';
import { filterByMinBattery } from '../filters';
import { Empty, ErrorState, GradeBadge, Loading, ProductCard } from '../components';

const GRADE_BY_CODE = (meta: Meta | null, code: string) =>
  meta?.grades.find((g) => g.code === code)?.name ?? code;

const CATEGORY_BY_SLUG = (meta: Meta | null, slug: string) =>
  meta?.categories.find((c) => c.slug === slug)?.name ?? slug;

export function Home() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [grade, setGrade] = useState('');
  const [sort, setSort] = useState('');
  const [minBattery, setMinBattery] = useState('');

  const load = () => {
    setError('');
    api.products({ q, category, grade, sort }).then(setProducts).catch((e) => setError(e.message));
  };

  useEffect(() => {
    api.meta().then(setMeta).catch(() => setMeta(null));
  }, []);

  useEffect(load, [q, category, grade, sort]);

  const visible = filterByMinBattery(
    products ?? [],
    minBattery === '' ? null : Number(minBattery),
  );

  return (
    <div>
      <h1>Thiết bị đã kiểm định</h1>
      <p className="muted">Cấp độ và độ pin của từng máy, ghi rõ trước khi bạn mua.</p>

      <div className="toolbar">
        <input
          className="input"
          placeholder="Tìm theo tên…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          data-testid="search-input"
        />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} data-testid="category-filter">
          <option value="">Tất cả danh mục</option>
          {meta?.categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select className="input" value={grade} onChange={(e) => setGrade(e.target.value)} data-testid="grade-filter">
          <option value="">Tất cả cấp độ</option>
          {meta?.grades.map((g) => (
            <option key={g.code} value={g.code}>{g.code} — {g.name}</option>
          ))}
        </select>
        <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} data-testid="sort-select">
          <option value="">Mặc định</option>
          <option value="price_asc">Giá: thấp → cao</option>
          <option value="price_desc">Giá: cao → thấp</option>
          <option value="battery_desc">Pin: cao → thấp</option>
          <option value="battery_asc">Pin: thấp → cao</option>
        </select>
        <select className="input" value={minBattery} onChange={(e) => setMinBattery(e.target.value)} data-testid="battery-filter">
          <option value="">Pin: tất cả</option>
          <option value="70">Pin ≥ 70%</option>
          <option value="80">Pin ≥ 80%</option>
          <option value="90">Pin ≥ 90%</option>
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : products == null ? (
        <Loading />
      ) : visible.length === 0 ? (
        <Empty title="Không có thiết bị phù hợp" hint="Thử bỏ bớt điều kiện lọc." />
      ) : (
        <div className="grid">
          {visible.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              gradeName={GRADE_BY_CODE(meta, p.grade)}
              categoryName={CATEGORY_BY_SLUG(meta, p.category)}
            />
          ))}
        </div>
      )}

      <div className="mt card" hidden={!meta}>
        <h3>Cấp độ thiết bị</h3>
        {meta?.grades.map((g) => (
          <div key={g.code} style={{ display: 'flex', gap: 10, alignItems: 'center', margin: '4px 0' }}>
            <GradeBadge grade={g.code} name={g.code} />
            <span>{g.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
