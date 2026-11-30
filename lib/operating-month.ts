export const OPERATING_YEAR_MONTH = '2026-11';
export const ADMIN_CLASS_OPERATING_YEAR_MONTH = '2026-12';

export const SUPPORTED_CLASS_UPDATE_MONTHS = [
  ADMIN_CLASS_OPERATING_YEAR_MONTH,
  '2026-11',
  '2026-10',
  '2026-09',
  '2026-08',
  '2026-07',
  '2026-06',
  '2026-05',
];

export function formatYearMonth(yearMonth: string) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(yearMonth);
  return match ? `${match[1]}년 ${Number(match[2])}월` : yearMonth;
}

export const CLASS_KEYS = [
  '600-monwed',
  '600-tuthu',
  '800-monwed',
  '800-tuthu',
] as const;

export type ClassKey = (typeof CLASS_KEYS)[number];

export function isClassKey(value: unknown): value is ClassKey {
  return typeof value === 'string' && CLASS_KEYS.includes(value as ClassKey);
}

export function normalizeYearMonth(value: unknown, fallback = OPERATING_YEAR_MONTH) {
  const yearMonth = String(value ?? '').trim();
  return /^\d{4}-\d{2}$/.test(yearMonth) ? yearMonth : fallback;
}
