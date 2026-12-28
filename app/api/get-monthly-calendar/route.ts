import { NextRequest, NextResponse } from 'next/server';
import { normalizeYearMonth } from '../../../lib/operating-month';
import { supabaseAdmin } from '../../../lib/supabase-admin';

export const dynamic = 'force-dynamic';

type MonthlyCalendarRow = {
  year_month: string;
  year: number;
  month: number;
  mon_wed_dates: number[] | null;
  tue_thu_dates: number[] | null;
  special_dates: Array<{ day: number; label: string }> | null;
  d1_special_dates: Array<{ day: number; label: string }> | null;
  toeic_test_dates: number[] | null;
  memo: string | null;
  is_current: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

const MONTHLY_DANNY_LABEL = '월간데니';
const SIX_HUNDRED_ONLY_LABELS = new Set(['600수업만 있는 날', '600반 추가수업']);

function normalizeScheduleLabel(label: string) {
  const trimmed = label.trim();
  if (trimmed.includes('관리특강') || trimmed.includes('월간데니')) return MONTHLY_DANNY_LABEL;
  return trimmed;
}

function mapRowToItem(row: MonthlyCalendarRow) {
  const specialDates = Array.isArray(row.special_dates)
    ? row.special_dates.map((item) => ({
        ...item,
        label: normalizeScheduleLabel(item.label),
      }))
    : [];
  const sixHundredOnlyDates = specialDates
    .filter((item) => SIX_HUNDRED_ONLY_LABELS.has(item.label))
    .map((item) => item.day);
  const monthlyDennyDates = specialDates
    .filter((item) => item.label === MONTHLY_DANNY_LABEL)
    .map((item) => item.day);

  return {
    yearMonth: row.year_month,
    year: row.year,
    month: row.month,
    monWedDates: Array.isArray(row.mon_wed_dates) ? row.mon_wed_dates : [],
    tueThuDates: Array.isArray(row.tue_thu_dates) ? row.tue_thu_dates : [],
    sixHundredOnlyDates,
    monthlyDennyDates,
    specialDates: specialDates.filter(
      (item) => !SIX_HUNDRED_ONLY_LABELS.has(item.label) && item.label !== MONTHLY_DANNY_LABEL
    ),
    d1SpecialDates: Array.isArray(row.d1_special_dates)
      ? row.d1_special_dates.map((item) => ({
          ...item,
          label: normalizeScheduleLabel(item.label),
        }))
      : [],
    toeicTestDates: Array.isArray(row.toeic_test_dates) ? row.toeic_test_dates : [],
    memo: row.memo || '',
    isCurrent: row.is_current,
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
  };
}

export async function GET(request: NextRequest) {
  const requestedMonth = request.nextUrl.searchParams.get('yearMonth');
  const yearMonth = normalizeYearMonth(requestedMonth);
  try {
    // The public homepage and schedule admin pages follow the month selected
    // by the saved schedule, independently of the student board operating month.
    const readSchedule = (column: 'year_month' | 'is_current', value: string | boolean) =>
      supabaseAdmin
        .from('monthly_calendar')
        .select(
          'year_month, year, month, mon_wed_dates, tue_thu_dates, special_dates, d1_special_dates, toeic_test_dates, memo, is_current, created_at, updated_at'
        )
        .eq(column, value)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

    let { data, error } = requestedMonth
      ? await readSchedule('year_month', yearMonth)
      : await readSchedule('is_current', true);

    if (!requestedMonth && !data && !error) {
      ({ data, error } = await readSchedule('year_month', yearMonth));
    }

    if (error) {
      console.error('get-monthly-calendar current error:', error);

      return NextResponse.json(
        { success: false, message: '월간 캘린더를 불러오지 못했습니다.' },
        { status: 500 }
      );
    }

    if (data) {
      return NextResponse.json({
        success: true,
        item: mapRowToItem(data as MonthlyCalendarRow),
      });
    }

    return NextResponse.json({
      success: true,
      item: null,
      yearMonth,
      message: '월간 캘린더가 아직 등록되지 않았습니다.',
    });
  } catch (error) {
    console.error('get-monthly-calendar catch error:', error);

    return NextResponse.json(
      { success: false, message: '월간 캘린더를 불러오지 못했습니다.' },
      { status: 500 }
    );
  }
}
