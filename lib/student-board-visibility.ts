import { CLASS_KEYS, type ClassKey, OPERATING_YEAR_MONTH } from './operating-month';

const CLASS_LABELS: Record<ClassKey, string> = {
  '600-monwed': '600 월수반',
  '600-tuthu': '600 화목반',
  '800-monwed': '800 월수반',
  '800-tuthu': '800 화목반',
};

const CLASS_PATHS: Record<ClassKey, string> = {
  '600-monwed': '/student/class-600-monwed',
  '600-tuthu': '/student/class-600-tuthu',
  '800-monwed': '/student/class-800-monwed',
  '800-tuthu': '/student/class-800-tuthu',
};

export type StudentBoardLink = {
  yearMonth: string;
  classKey: ClassKey;
  label: string;
  href: string;
};

export function isStudentBoardMonthVisible(yearMonth: string) {
  return yearMonth === OPERATING_YEAR_MONTH;
}

export function buildStudentBoardLinks(
  classKeysByMonth: Record<string, string[]>
): StudentBoardLink[] {
  const yearMonth = OPERATING_YEAR_MONTH;
  const monthNumber = Number(yearMonth.slice(5));
  const classKeys = classKeysByMonth[yearMonth] ?? [];

  return CLASS_KEYS.filter((classKey) => classKeys.includes(classKey)).map((classKey) => ({
    yearMonth,
    classKey,
    label: `${monthNumber}월 ${CLASS_LABELS[classKey]}`,
    href: `${CLASS_PATHS[classKey]}?yearMonth=${encodeURIComponent(yearMonth)}`,
  }));
}
