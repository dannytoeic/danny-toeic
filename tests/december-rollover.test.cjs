/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, dependencies) {
  const loaded = { exports: {} };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { module: loaded, exports: loaded.exports, Date, URL, console,
    require: (name) => { assert.ok(name in dependencies, name); return dependencies[name]; } });
  return loaded.exports;
}
const plain = x => JSON.parse(JSON.stringify(x));
const operating = load('lib/operating-month.ts', {});
const visibility = load('lib/student-board-visibility.ts', { './operating-month': operating });
const response = { NextResponse: { json: (body, options = {}) => ({ body: plain(body), status: options.status || 200 }) } };
function setup(grants, ranges = new Map(), cards = []) {
  const account = { student_id: 'fixture-id', username: 'fixture', password: 'fixture-password', name: 'Fixture', is_active: true, month_key: '2026-11', class_key: '600-monwed', class_keys: ['600-monwed'] };
  const document = { rows: Object.entries(grants).map(([year_month, class_keys]) => ({ student_id: account.student_id, username: account.username, year_month, class_keys })) };
  const reads = [];
  const client = { from(table) {
    const filters = {}; let columns = '';
    const q = {
      select(value) { columns = value; return q; },
      eq(k, v) { filters[k] = v; return q; },
      maybeSingle() { return q; },
      then(resolve) {
        reads.push({ table, filters: { ...filters } });
        if (table === 'student_month_permissions') return Promise.resolve({ error: { code: 'PGRST205' } }).then(resolve);
        if (table === 'site_notices') return Promise.resolve({ data: { content_text: JSON.stringify(document) } }).then(resolve);
        if (table === 'student_accounts') {
          if (columns.includes('class_keys_by_month')) return Promise.resolve({ error: { code: 'PGRST204' } }).then(resolve);
          return Promise.resolve({ data: account }).then(resolve);
        }
        assert.equal(table, 'class_updates');
        return Promise.resolve({ data: { year_month: filters.year_month, class_key: filters.class_key, global_notice_text: '', cards } }).then(resolve);
      },
    }; return q;
  } };
  const permissions = load('lib/student-month-permissions.ts', { './supabase-admin': { supabaseAdmin: client } });
  const dependencies = { 'next/server': response, '../../../lib/supabase-admin': { supabaseAdmin: client },
    '../../../lib/operating-month': operating, '../../../lib/student-board-visibility': visibility,
    '../../../lib/student-month-permissions': permissions,
    '../../../lib/student-class-access-ranges': { accessRangeKey: (...parts) => parts.join('__'), fetchStudentClassAccessRanges: async () => ({ byKey: ranges, error: null }) } };
  return { reads,
    login: load('app/api/student-login/route.ts', dependencies).POST,
    boards: load('app/api/get-student-boards/route.ts', dependencies).GET,
    board: load('app/api/get-class-updates-for-student/route.ts', dependencies).GET };
}
const req = (path) => ({ nextUrl: new URL(`https://example.test${path}`), headers: { get: () => '' } });
test('Actual login, board links and board API agree for all four December grants with legacy DB fallback', async () => {
  for (const key of operating.CLASS_KEYS) {
    const api = setup({ '2026-11': ['600-monwed'], '2026-12': [key] });
    const login = await api.login({ json: async () => ({ username: 'fixture', password: 'fixture-password' }) });
    assert.equal(login.status, 200);
    assert.equal(login.body.student.monthKey, '2026-12');
    assert.deepEqual(login.body.student.classKeys, [key]);
    const boards = await api.boards(req('/api/get-student-boards?username=fixture'));
    const december = boards.body.boards.filter(x => x.yearMonth === '2026-12');
    assert.deepEqual(december.map(x => x.classKey), [key]);
    const board = await api.board(req(`/api/get-class-updates-for-student?username=fixture&classKey=${key}`));
    assert.equal(board.status, 200);
    assert.equal(board.body.yearMonth, '2026-12');
    assert.deepEqual(board.body.cards, []);
    assert.match(december[0].label, /^12\uC6D4 /);
    assert.equal(login.body.student.classKey, key);
    assert.ok(api.reads.some(x => x.table === 'class_updates' && x.filters.year_month === '2026-12'));
    const other = operating.CLASS_KEYS.find(x => x !== key);
    assert.equal((await api.board(req(`/api/get-class-updates-for-student?username=fixture&classKey=${other}`))).status, 403);
  }
});
test('November-only permissions do not create December links or authorize any December board', async () => {
  const api = setup({ '2026-11': [...operating.CLASS_KEYS] });
  const login = await api.login({ json: async () => ({ username: 'fixture', password: 'fixture-password' }) });
  assert.deepEqual(login.body.student.classKeys, []);
  assert.equal(login.body.student.classKey, '');
  assert.equal(login.body.student.monthKey, '2026-12');
  assert.deepEqual(login.body.student.classKeysByMonth['2026-11'], plain(operating.CLASS_KEYS));
  const boards = await api.boards(req('/api/get-student-boards?username=fixture'));
  assert.deepEqual(boards.body.boards, []);
  assert.equal((await api.board(req('/api/get-class-updates-for-student?username=fixture&classKey=600-monwed&yearMonth=2026-11'))).status, 403);
  for (const key of operating.CLASS_KEYS) assert.equal((await api.board(req(`/api/get-class-updates-for-student?username=fixture&classKey=${key}`))).status, 403);
  assert.equal(api.reads.some(x => x.table === 'class_updates'), false);
});

test('Monthly APIs select the requested month and never fall back to November', async () => {
  for (const kind of ['calendar', 'timetable']) {
    const reads = [];
    const client = { from(table) {
      let filter, month;
      const q = { select() { return q; }, eq(key, value) { filter = key; month = value; return q; },
        order() { return q; }, limit() { return q; }, maybeSingle() {
          reads.push({ table, filter, month });
          return Promise.resolve({ data: filter === 'year_month' && month === '2026-11' ? { year_month: month, year: 2026, month: 11, rows: [] } : null });
        } };
      return q;
    } };
    const { GET } = load(`app/api/get-monthly-${kind}/route.ts`, {
      'next/server': response, '../../../lib/operating-month': operating,
      '../../../lib/supabase-admin': { supabaseAdmin: client },
    });
    assert.equal((await GET(req('/api/schedule'))).body.item, null);
    const november = await GET(req('/api/schedule?yearMonth=2026-11'));
    assert.equal(november.body.item.yearMonth, '2026-11');
    assert.deepEqual(reads.map(x => [x.filter, x.month]), [['is_current', true], ['year_month', '2026-12'], ['year_month', '2026-11']]);
  }
});

test('Student schedules reuse existing December data and do not show it on November boards', async () => {
  const client = { from() { return { select() { return this; }, in() {
    return Promise.resolve({ data: [
      { notice_key: 'student_class_calendar', content_text: JSON.stringify({ yearMonth: '2026-12', year: 2026, month: 12, monWedDates: [2, 4] }) },
      { notice_key: 'student_class_timetable', content_text: JSON.stringify({ yearMonth: '2026-12', rows: [{ time: 'fixture-time' }] }) },
      { notice_key: 'student_class_calendar_2026-09', content_text: JSON.stringify({ yearMonth: '2026-09', year: 2026, month: 9 }) },
    ] });
  } }; } };
  const { GET } = load('app/api/student-class-schedule/route.ts', {
    'next/server': response, '../../../lib/operating-month': operating,
    '../../../lib/supabase-admin': { supabaseAdmin: client },
  });
  const december = await GET({ url: 'https://example.test/api/student-class-schedule' });
  assert.equal(december.body.calendar.yearMonth, '2026-12');
  assert.deepEqual(december.body.calendar.monWedDates, [2, 4]);
  assert.equal(december.body.timetable.rows[0].time, 'fixture-time');
  const november = await GET({ url: 'https://example.test/api/student-class-schedule?yearMonth=2026-11' });
  assert.equal(november.body.calendar, null);
  assert.equal(november.body.timetable, null);
});

test('Actual student API enforces an inclusive end card on every response shape', async () => {
  const days = ['id1', 'id2', 'id3', 'id4', 'added-later'].map((id, i) => ({ id, dayLabel: 'Day ' + (i + 1) }));
  const range = new Map([
    ['fixture-id__2026-12__800-tuthu', { endCardId: 'id3', startCardId: null, startOrder: null }],
    ['fixture-id__2026-12__600-monwed', { startCardId: 'id3', startOrder: 3 }],
  ]);
  const api = setup({ '2026-12': ['800-tuthu', '600-monwed'] }, range, days);
  const get = (classKey) => api.board(req('/api/get-class-updates-for-student?username=fixture&classKey=' + classKey));
  const ids = (list) => list.map(card => card.id);
  const until = await get('800-tuthu');
  assert.equal(until.status, 200);
  for (const list of [until.body.cards, until.body.items, until.body.data, until.body.item.cards, until.body.classUpdate.cards, until.body.updates['800-tuthu'].cards]) {
    assert.deepEqual(ids(list), ['id1', 'id2', 'id3']);
  }
  assert.deepEqual(ids((await get('600-monwed')).body.cards), ['id3', 'id4', 'added-later']);
  range.set('fixture-id__2026-12__800-tuthu', { endCardId: 'deleted' });
  assert.deepEqual((await get('800-tuthu')).body.cards, []);
  range.delete('fixture-id__2026-12__800-tuthu');
  assert.deepEqual(ids((await get('800-tuthu')).body.cards), ids(days));
});

test('Pinned or newest-first numbered lesson cards keep their display order without changing access boundaries', async () => {
  const dayCards = [4, 2, 5, 3, 1, 11, 10].map(n => ({ id: 'd' + n, dayLabel: 'Day ' + n }));
  const ranges = new Map([
    ['fixture-id__2026-12__800-tuthu', { endCardId: 'd3' }],
    ['fixture-id__2026-12__800-monwed', { startCardId: 'd3', startOrder: 4 }],
  ]);
  const api = setup({ '2026-12': ['800-monwed', '800-tuthu'] }, ranges, dayCards);
  const get = async key => (await api.board(req('/api/get-class-updates-for-student?username=fixture&classKey=' + key))).body.cards.map(card => card.id);
  assert.deepEqual(await get('800-tuthu'), ['d2','d3','d1']);
  assert.deepEqual(await get('800-monwed'), ['d4','d5','d3','d11','d10']);
});

test('Saving January class schedules keeps the December class schedules intact', async () => {
  const rows = new Map();
  const db = { from(table) {
    assert.equal(table, 'site_notices');
    const query = {
      select() { return query; },
      in(_, keys) { return Promise.resolve({ data: keys.flatMap(key => rows.has(key) ? [rows.get(key)] : []) }); },
      upsert(row) { rows.set(row.notice_key, row); return Promise.resolve({ error: null }); },
    };
    return query;
  } };
  const { GET, POST } = load('app/api/student-class-schedule/route.ts', {
    'next/server': response, '../../../lib/operating-month': operating,
    '../../../lib/supabase-admin': { supabaseAdmin: db },
  });
  const get = (month) => GET({ url: 'https://example.test/api/student-class-schedule?yearMonth=' + month });
  const post = (type, item) => POST({ json: async () => ({ type, item }) });
  rows.set('student_class_calendar', { notice_key: 'student_class_calendar', content_text: JSON.stringify({ yearMonth: '2026-12', year: 2026, month: 12, monWedDates: [2] }), updated_at: '2026-12-01T00:00:00Z' });
  rows.set('student_class_timetable', { notice_key: 'student_class_timetable', content_text: JSON.stringify({ yearMonth: '2026-12', title: 'December' }), updated_at: '2026-12-01T00:00:00Z' });
  assert.equal((await post('calendar', { yearMonth: '2027-01', year: 2026, month: 12 })).status, 400);
  assert.equal((await post('calendar', { yearMonth: '2027-01', year: 2027, month: 1, monWedDates: [4, 6] })).status, 200);
  assert.equal((await post('timetable', { yearMonth: '2027-01', title: 'January' })).status, 200);
  assert.deepEqual((await get('2026-12')).body.calendar.monWedDates, [2]);
  assert.equal((await get('2026-12')).body.timetable.title, 'December');
  assert.deepEqual((await get('2027-01')).body.calendar.monWedDates, [4, 6]);
  assert.equal((await get('2027-01')).body.timetable.title, 'January');
  assert.equal((await get('2027-02')).body.calendar, null);
  assert.equal((await get('2027-02')).body.timetable, null);
});

test('The December class-board view can show January schedules without changing the class month', () => {
  let stateIndex, requestedSelection, monthData;
  const jsx = (type, props) => ({ type, props });
  const { default: StudentBoard } = load('app/student/components/StudentClassPage.tsx', {
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    'next/link': 'link',
    'next/navigation': { useRouter: () => ({ push() {} }) },
    react: {
      useEffect() {},
      useMemo: (fn) => fn(),
      useState(initial) {
        const slot = stateIndex++;
        const overrides = {
          0: { id: 'fixture', name: 'Fixture' }, 1: '2026-12', 2: false, 4: '',
          5: true, 7: { boardMonth: '2026-12', byMonth: monthData }, 8: requestedSelection,
        };
        return [overrides[slot] ?? initial, (value) => { if (slot === 8) requestedSelection = value; }];
      },
    },
    '../../../lib/operating-month': operating,
    './StudentClassSchedule': { StudentClassCalendar: 'calendar-component', StudentClassTimetable: 'timetable-component' },
  });
  function walk(node) {
    if (Array.isArray(node)) return node.flatMap(walk);
    if (!node || typeof node !== 'object') return [];
    return [node, ...walk(node.props?.children)];
  }
  const render = () => { stateIndex = 0; return walk(StudentBoard({ classKey: '800-tuthu', title: '800 화목반' })); };
  const december = { calendar: { yearMonth: '2026-12' }, timetable: { yearMonth: '2026-12' } };
  const january = { calendar: { yearMonth: '2027-01' }, timetable: { yearMonth: '2027-01' } };
  monthData = { '2026-12': december, '2027-01': january };
  let nodes = render();
  assert.ok(nodes.some(n => n.type === 'calendar-component' && n.props.item === december.calendar));
  const next = nodes.find(n => n.type === 'button' && n.props.children === '2027년 1월');
  assert.ok(next);
  next.props.onClick();
  nodes = render();
  assert.ok(nodes.some(n => n.type === 'h1' && JSON.stringify(n.props.children).includes('12월')));
  assert.ok(nodes.some(n => n.type === 'calendar-component' && n.props.item === january.calendar));
  assert.ok(nodes.some(n => n.type === 'timetable-component' && n.props.item === january.timetable));

  // The production scenario: January is saved but December is no longer returned.
  requestedSelection = null;
  monthData = { '2027-01': january };
  nodes = render();
  assert.ok(nodes.some(n => n.type === 'calendar-component' && n.props.item === january.calendar));
  assert.ok(nodes.some(n => n.type === 'timetable-component' && n.props.item === january.timetable));
});

test('Homepage calendar and timetable follow the saved current schedule without moving the student operating month', async () => {
  for (const [route, table] of [
    ['get-monthly-calendar','monthly_calendar'],
    ['get-monthly-timetable','monthly_timetable'],
  ]) {
    const rows = [
      { year_month: '2026-12', year: 2026, month: 12, title: 'December', is_current: false, updated_at: '2026-12-01' },
      { year_month: '2027-01', year: 2027, month: 1, title: 'January', is_current: true, updated_at: '2026-12-28' },
    ];
    const db = { from(name) {
      assert.equal(name, table);
      let result = [...rows];
      const q = {
        select() { return q; },
        eq(key, value) { result = result.filter(row => row[key] === value); return q; },
        order() { result.sort((a,b) => b.updated_at.localeCompare(a.updated_at)); return q; },
        limit(n) { result = result.slice(0,n); return q; },
        maybeSingle() { return Promise.resolve({data: result[0] || null, error: null}); },
      };
      return q;
    }};
    const {GET} = load('app/api/' + route + '/route.ts', {
      'next/server': response,
      '../../../lib/operating-month': operating,
      '../../../lib/supabase-admin': {supabaseAdmin: db},
    });
    const get = (suffix='') => GET(req('/api/' + route + suffix));
    assert.equal((await get()).body.item.yearMonth, '2027-01');
    assert.equal((await get('?yearMonth=2026-12')).body.item.yearMonth, '2026-12');
    assert.equal((await get('?yearMonth=2027-01')).body.item.yearMonth, '2027-01');
    assert.equal((await get('?yearMonth=2027-02')).body.item, null);
    rows[1].is_current = false;
    assert.equal((await get()).body.item.yearMonth, '2026-12');
    assert.equal(operating.OPERATING_YEAR_MONTH, '2026-12');
  }
});
