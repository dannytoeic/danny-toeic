import { NextRequest, NextResponse } from 'next/server';
import { normalizeYearMonth } from '../../../lib/operating-month';
import { supabaseAdmin } from '../../../lib/supabase-admin';

type TimetableRow = {
  time: string;
  class600MonWed: string;
  class600TueThu: string;
  class800MonWed: string;
  class800TueThu: string;
};

type MonthlyTimetableRow = {
  year_month: string;
  title: string | null;
  rows: TimetableRow[] | null;
  memo: string | null;
  is_current: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

function normalizeRows(value: unknown): TimetableRow[] {
  if (!Array.isArray(value)) return [];

  return value.map((item) => {
    const row = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};

    return {
      time: String(row.time ?? ''),
      class600MonWed: String(row.class600MonWed ?? ''),
      class600TueThu: String(row.class600TueThu ?? ''),
      class800MonWed: String(row.class800MonWed ?? ''),
      class800TueThu: String(row.class800TueThu ?? ''),
    };
  });
}

function mapRowToItem(row: MonthlyTimetableRow) {
  return {
    yearMonth: row.year_month,
    title: row.title || '',
    rows: normalizeRows(row.rows),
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
        .from('monthly_timetable')
        .select('year_month, title, rows, memo, is_current, created_at, updated_at')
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
      console.error('get-monthly-timetable current error:', error);

      return NextResponse.json(
        { success: false, message: '월간 시간표를 불러오지 못했습니다.' },
        { status: 500 }
      );
    }

    if (data) {
      return NextResponse.json({
        success: true,
        item: mapRowToItem(data as MonthlyTimetableRow),
      });
    }

    return NextResponse.json({
      success: true,
      item: null,
      yearMonth,
      message: '월간 시간표가 아직 등록되지 않았습니다.',
    });
  } catch (error) {
    console.error('get-monthly-timetable catch error:', error);

    return NextResponse.json(
      { success: false, message: '월간 시간표를 불러오지 못했습니다.' },
      { status: 500 }
    );
  }
}
