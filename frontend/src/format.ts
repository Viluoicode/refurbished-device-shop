export function money(vnd: number): string {
  return `${vnd.toLocaleString('vi-VN')} ₫`;
}

export const GRADE_LABEL: Record<string, string> = {
  A: 'A — Như mới',
  B: 'B — Trầy nhẹ',
  C: 'C — Trầy rõ',
  Parts: 'Parts — Lấy linh kiện',
};

export const GRADE_CLASS: Record<string, string> = {
  A: 'grade-A',
  B: 'grade-B',
  C: 'grade-C',
  Parts: 'grade-Parts',
};

export const GRADE_COLOR: Record<string, string> = {
  A: '#06D6A0',
  B: '#FFC145',
  C: '#F78C6B',
  Parts: '#EF476F',
};

export function batteryColor(pct: number): string {
  if (pct >= 80) return '#06D6A0';
  if (pct >= 50) return '#FFC145';
  return '#EF476F';
}
