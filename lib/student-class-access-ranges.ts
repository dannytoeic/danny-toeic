import { supabaseAdmin } from './supabase-admin';

export type StudentClassAccessRange = {
  studentId: string;
  yearMonth: string;
  classKey: string;
  startCardId: string | null;
  startOrder: number | null;
  endCardId?: string | null;
};

type StudentClassAccessRangeRow = {
  student_id: string | null;
  year_month: string | null;
  class_key: string | null;
  start_card_id: string | null;
  start_order: number | null;
};

type FallbackAccessRangeRow = {
  notice_key: string;
  content_text: string | null;
  updated_at: string | null;
};

const FALLBACK_NOTICE_KEY = 'student_class_access_ranges';
const END_CARD_PREFIX = '__end_card_v1__:';
// Older code treats this as an unreachable lower bound. A rollback must not
// expose cards when it does not understand the encoded upper bound.
const LEGACY_DENY_ORDER = 2_147_483_647;

function storageBoundary(range: Pick<StudentClassAccessRange, 'startCardId' | 'startOrder' | 'endCardId'>) {
  const end = String(range.endCardId ?? '').trim();
  return end ? {
    start_card_id: END_CARD_PREFIX + end,
    start_order: LEGACY_DENY_ORDER,
  } : {
    start_card_id: String(range.startCardId ?? '').trim() || null,
    start_order: Number.isFinite(Number(range.startOrder)) ? Number(range.startOrder) : null,
  };
}

export function accessRangeKey(studentId: string, yearMonth: string, classKey: string) {
  return `${studentId}__${yearMonth}__${classKey}`;
}

export function isMissingAccessRangesTableError(error: unknown) {
  const code = String((error as { code?: string } | null)?.code ?? '');
  const message = String((error as { message?: string } | null)?.message ?? '');

  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    /relation.*student_class_access_ranges.*does not exist/i.test(message)
  );
}

function mapRow(row: StudentClassAccessRangeRow): StudentClassAccessRange | null {
  const studentId = String(row.student_id ?? '').trim();
  const yearMonth = String(row.year_month ?? '').trim();
  const classKey = String(row.class_key ?? '').trim();

  if (!studentId || !yearMonth || !classKey) return null;

  const startCardId = String(row.start_card_id ?? '').trim() || null;
  const startOrder = Number.isFinite(Number(row.start_order)) ? Number(row.start_order) : null;
  if (startOrder === LEGACY_DENY_ORDER && startCardId?.startsWith(END_CARD_PREFIX)) {
    const endCardId = startCardId.slice(END_CARD_PREFIX.length).trim();
    if (endCardId) return { studentId, yearMonth, classKey, endCardId, startCardId: null, startOrder: null };
  }

  return { studentId, yearMonth, classKey, startCardId, startOrder, endCardId: null };
}

function safeJsonParse(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function parseFallbackAccessRangeRows(value: unknown): StudentClassAccessRange[] {
  const parsed = typeof value === 'string' ? safeJsonParse(value) : value;
  const obj = (parsed ?? {}) as Record<string, unknown>;
  const rows = Array.isArray(obj.rows) ? obj.rows : [];

  return rows.reduce<StudentClassAccessRange[]>((acc, item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const mapped = mapRow({
      student_id: String(row.student_id ?? row.studentId ?? '').trim() || null,
      year_month: String(row.year_month ?? row.yearMonth ?? '').trim() || null,
      class_key: String(row.class_key ?? row.classKey ?? '').trim() || null,
      start_card_id: String(row.start_card_id ?? row.startCardId ?? '').trim() || null,
      start_order: Number.isFinite(Number(row.start_order ?? row.startOrder))
        ? Number(row.start_order ?? row.startOrder)
        : null,
    });

    if (mapped) {
      const previewEnd = String(row.end_card_id ?? row.endCardId ?? '').trim();
      acc.push(previewEnd && !mapped.endCardId
        ? { ...mapped, endCardId: previewEnd, startCardId: null, startOrder: null }
        : mapped);
    }

    return acc;
  }, []);
}

function mapRangesByKey(ranges: StudentClassAccessRange[]) {
  return new Map(
    ranges.map((range) => [
      accessRangeKey(range.studentId, range.yearMonth, range.classKey),
      range,
    ])
  );
}

export async function fetchStudentClassAccessRanges(studentId?: string) {
  const fallbackResult = await fetchFallbackStudentClassAccessRanges(studentId);
  let query = supabaseAdmin
    .from('student_class_access_ranges')
    .select('student_id, year_month, class_key, start_card_id, start_order');

  const normalizedStudentId = String(studentId ?? '').trim();
  if (normalizedStudentId) {
    query = query.eq('student_id', normalizedStudentId);
  }

  const { data, error } = await query;

  if (error) {
    if (isMissingAccessRangesTableError(error)) {
      return {
        available: fallbackResult.available,
        ranges: fallbackResult.ranges,
        byKey: fallbackResult.byKey,
        error: fallbackResult.error,
      };
    }

    return {
      available: false,
      ranges: [] as StudentClassAccessRange[],
      byKey: new Map<string, StudentClassAccessRange>(),
      error,
    };
  }

  const ranges = Array.isArray(data)
    ? (data as StudentClassAccessRangeRow[])
        .map((row) => mapRow(row))
        .filter((row): row is StudentClassAccessRange => Boolean(row))
    : [];
  const mergedByKey = mapRangesByKey([...(fallbackResult.ranges ?? []), ...ranges]);
  const mergedRanges = Array.from(mergedByKey.values());

  return { available: true, ranges: mergedRanges, byKey: mergedByKey, error: null };
}

export async function upsertStudentClassAccessRanges(ranges: StudentClassAccessRange[]) {
  const rows = ranges
    .map((range) => ({
      student_id: String(range.studentId ?? '').trim(),
      year_month: String(range.yearMonth ?? '').trim(),
      class_key: String(range.classKey ?? '').trim(),
      endCardId: String(range.endCardId ?? '').trim() || null,
      ...storageBoundary(range),
      updated_at: new Date().toISOString(),
    }))
    .filter((row) => row.student_id && row.year_month && row.class_key);

  if (rows.length === 0) {
    return { available: true, error: null, rowsWritten: 0 };
  }

  for (const row of rows) {
    if (!row.endCardId) continue;
    const { data, error } = await supabaseAdmin.from('class_updates').select('cards')
      .eq('year_month', row.year_month).eq('class_key', row.class_key).maybeSingle();
    if (error || !Array.isArray(data?.cards) || !data.cards.some(
      (card: { id?: unknown } | null) => String(card?.id ?? '').trim() === row.endCardId
    ) || data.cards.some(
      (card: { id?: unknown } | null) => String(card?.id ?? '').trim() === row.start_card_id
    )) {
      return { available: false, error: error ?? new Error('Invalid end card.'), rowsWritten: 0 };
    }
  }

  const { error } = await supabaseAdmin
    .from('student_class_access_ranges')
    .upsert(rows.map((row) => ({
      student_id: row.student_id, year_month: row.year_month, class_key: row.class_key,
      start_card_id: row.start_card_id, start_order: row.start_order, updated_at: row.updated_at,
    })), {
      onConflict: 'student_id,year_month,class_key',
    });

  if (error) {
    if (isMissingAccessRangesTableError(error)) {
      return upsertFallbackStudentClassAccessRanges(ranges);
    }

    return { available: false, error, rowsWritten: 0 };
  }

  const fallbackWrite = await upsertFallbackStudentClassAccessRanges(ranges);
  if (fallbackWrite.error) {
    console.error('student_class_access_ranges fallback sync error:', fallbackWrite.error);
  }

  return { available: true, error: null, rowsWritten: rows.length };
}

async function fetchFallbackStudentClassAccessRanges(studentId?: string) {
  const { data, error } = await supabaseAdmin
    .from('site_notices')
    .select('notice_key, content_text, updated_at')
    .eq('notice_key', FALLBACK_NOTICE_KEY)
    .maybeSingle();

  if (error) {
    return {
      available: false,
      ranges: [] as StudentClassAccessRange[],
      byKey: new Map<string, StudentClassAccessRange>(),
      error,
    };
  }

  const normalizedStudentId = String(studentId ?? '').trim();
  const ranges = parseFallbackAccessRangeRows(
    (data as FallbackAccessRangeRow | null)?.content_text
  ).filter((range) => !normalizedStudentId || range.studentId === normalizedStudentId);
  const byKey = mapRangesByKey(ranges);

  return {
    available: true,
    ranges,
    byKey,
    error: null,
  };
}

async function upsertFallbackStudentClassAccessRanges(ranges: StudentClassAccessRange[]) {
  const existing = await fetchFallbackStudentClassAccessRanges();

  if (existing.error) {
    return { available: false, error: existing.error, rowsWritten: 0 };
  }

  const merged = mapRangesByKey(existing.ranges ?? []);

  for (const range of ranges) {
    const studentId = String(range.studentId ?? '').trim();
    const yearMonth = String(range.yearMonth ?? '').trim();
    const classKey = String(range.classKey ?? '').trim();

    if (!studentId || !yearMonth || !classKey) continue;

    merged.set(accessRangeKey(studentId, yearMonth, classKey), {
      studentId,
      yearMonth,
      classKey,
      endCardId: String(range.endCardId ?? '').trim() || null,
      startCardId: String(range.startCardId ?? '').trim() || null,
      startOrder: Number.isFinite(Number(range.startOrder)) ? Number(range.startOrder) : null,
    });
  }

  const updatedAt = new Date().toISOString();
  const { error } = await supabaseAdmin.from('site_notices').upsert(
    {
      notice_key: FALLBACK_NOTICE_KEY,
      title: 'Student class access ranges',
      content_text: JSON.stringify({
        rows: Array.from(merged.values()).map((range) => ({
          student_id: range.studentId,
          year_month: range.yearMonth,
          class_key: range.classKey,
          ...storageBoundary(range),
        })),
        updatedAt,
      }),
      updated_at: updatedAt,
    },
    { onConflict: 'notice_key' }
  );

  if (error) {
    return { available: false, error, rowsWritten: 0 };
  }

  return { available: true, error: null, rowsWritten: ranges.length };
}
