// 弁当オーダーを手元だけで動かす。本番のDBやサーバーには一切つながない。
//   node start.js  →  http://127.0.0.1:3100
// データはメモリ上の見本なので、止めると消える。
// 本物の Supabase ではないので、DBの制約や権限（RLS）の確認には使えない。
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const APP = path.join(__dirname, '..');
const DB_PORT = 54399;
const APP_PORT = 3100;

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const jstDate = (offset) => new Date(Date.now() + 9 * 3600e3 + offset * 86400e3).toISOString().slice(0, 10);

// ---- 見本データ ----
const NAMES = {
  a2: 'トリプルひれかつ',
  a3: 'タルタルチキン竜田',
  k1: 'ホイコーロー',
  e3: 'ハンバーグ',
  b2: 'しそ香る鶏もも塩だれ',
  b3: '具沢山天丼',
  b4: 'カキ＆白身フライ',
  k2: 'チキンカツトマトソース',
  c2: '鶏もも唐揚げ',
  c3: '本格中華野菜炒め',
  k3: '豚生姜焼き',
  k4: 'バラエティのり',
  d2: '鶏ささみと茄子の味噌仕立て',
  d4: 'だし香る濃口かつ丼',
  k5: '酢豚',
  k6: 'あんかけ焼きそば',
  k7: '鶏とじゃがいもの甘辛煮',
};
// 献立 A〜E の4枠。写真のある弁当は17種類なので、3つは2回出る
const GROUPS = {
  A: ['a2', 'a3', 'k1', 'e3'], B: ['b2', 'b3', 'b4', 'k2'], C: ['c2', 'c3', 'k3', 'k4'],
  D: ['d2', 'd4', 'k5', 'k6'], E: ['k7', 'e3', 'a3', 'c2'],
};
const bentos = [];
const menu_slots = [];
const byKey = {};
Object.entries(GROUPS).forEach(([group, keys]) => keys.forEach((key, i) => {
  if (!byKey[key]) {
    bentos.push(byKey[key] = {
      id: id(), name: NAMES[key] + '弁当', price: 400, description: '',
      image_url: `http://127.0.0.1:${DB_PORT}/img/${key}.jpg`, is_available: true,
      group_code: group, slot_no: i + 1, created_at: now(),
    });
  }
  menu_slots.push({ id: id(), group_code: group, slot_no: i + 1, bento_id: byKey[key].id });
}));

const users = [
  ['国際 太郎', '09000000001', 'it_specialist', '2年', 'A'],
  ['理工 花子', '09000000002', 'it_engineer', '1年', 'B'],
  ['弁当 次郎', '09000000003', 'game_creator', '3年', 'D'],
].map(([name, phone_number, department, grade, class_name]) =>
  ({ id: id(), name, phone_number, department, grade, class_name, created_at: now() }));

let code = 1000;
const orders = [];
const addOrder = (user_id, bento_id, pickup_date, pickup_location, quantity = 1) =>
  orders.push({
    id: id(), user_id, bento_id, quantity, total_price: 400 * quantity, pickup_location, pickup_date,
    reservation_code: String(++code), status: 'pending', received_at: null, created_at: now(),
  });
// 予約は今日から数えて平日3日分に入れる（土日は販売しないので）
const saleDays = [];
for (let off = 0; saleDays.length < 3; off++) {
  const day = new Date(jstDate(off) + 'T00:00:00Z').getUTCDay();
  if (day !== 0 && day !== 6) saleDays.push(jstDate(off));
}
saleDays.forEach((date, d) => users.forEach((u, i) =>
  addOrder(u.id, bentos[d * 4 + i].id, date, ['2号館', '5号館', '6号館'][i])));

const db = {
  bentos, menu_slots, users, orders,
  announcements: [{
    id: id(), title: '手元の確認用', text: 'これは手元で動かしている見本です。本番ではありません。',
    priority: 'normal', enabled: true, start_date: null, end_date: null, created_at: now(), updated_at: now(),
  }],
  closed_dates: [], menu_overrides: [], surveys: [], push_subscriptions: [], order_cancellations: [],
  system_settings: [], departments: [],
  maintenance_mode: [{ id: 1, enabled: false, updated_at: now() }],
};
const FK = { bento: ['bento_id', 'bentos'], user: ['user_id', 'users'] };
const files = new Map();

// ---- PostgREST のまねをする最小限の実装 ----
const unquote = (s) => s.replace(/^"(.*)"$/, '$1');
function matches(row, key, expr) {
  let [op, ...rest] = expr.split('.');
  if (op === 'not') return !matches(row, key, rest.join('.'));
  const v = rest.join('.');
  const x = row[key];
  if (op === 'eq') return String(x) === v;
  if (op === 'neq') return String(x) !== v;
  if (op === 'in') return v.slice(1, -1).split(',').map(unquote).includes(String(x));
  if (op === 'is') return v === 'null' ? x == null : String(x) === v;
  if (x == null) return false;
  if (op === 'gt') return String(x) > v;
  if (op === 'gte') return String(x) >= v;
  if (op === 'lt') return String(x) < v;
  if (op === 'lte') return String(x) <= v;
  throw new Error('未対応の条件: ' + op);
}
const RESERVED = ['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'];
const filterRows = (table, q) => db[table].filter((row) =>
  [...q].every(([k, v]) => RESERVED.includes(k) || matches(row, k, v)));

function shape(rows, q) {
  const out = [...rows];
  const order = q.get('order');
  if (order) {
    const keys = order.split(',').map((s) => s.split('.'));
    out.sort((a, b) => {
      for (const [k, dir] of keys) {
        if (a[k] === b[k]) continue;
        return (a[k] > b[k] ? 1 : -1) * (dir === 'desc' ? -1 : 1);
      }
      return 0;
    });
  }
  const limit = q.get('limit');
  const sel = q.get('select') || '*';
  return (limit ? out.slice(0, Number(limit)) : out).map((row) => {
    const r = { ...row };
    for (const m of sel.matchAll(/(\w+):\w+(?:!\w+)?\(/g)) {
      const [fk, table] = FK[m[1]] || [];
      if (fk) r[m[1]] = db[table].find((x) => x.id === row[fk]) || null;
    }
    return r;
  });
}

function rpc(name, a) {
  if (name === 'create_order') {
    let user = users.find((u) => u.phone_number === a.p_phone);
    const data = { name: a.p_name, phone_number: a.p_phone, department: a.p_department, grade: a.p_grade, class_name: a.p_class_name };
    if (user) Object.assign(user, data);
    else users.push((user = { id: id(), created_at: now(), ...data }));
    for (const it of a.p_items) addOrder(user.id, it.bentoId, it.pickupDate, a.p_pickup_location, it.quantity);
    return { success: true, userId: user.id };
  }
  if (name === 'retire_bento') {
    const b = bentos.find((x) => x.id === a.p_bento_id);
    if (b) b.is_available = false;
    return { success: true };
  }
  throw new Error('未対応の関数: ' + name);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${DB_PORT}`);
  const cors = {
    'Access-Control-Allow-Origin': /^http:\/\/(localhost|127\.0\.0\.1):3100$/.test(req.headers.origin || '')
      ? req.headers.origin : `http://127.0.0.1:${APP_PORT}`,
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,HEAD,POST,PATCH,DELETE,PUT,OPTIONS',
    'Access-Control-Expose-Headers': 'Content-Range',
  };
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { ...cors, 'Content-Type': 'application/json', ...headers });
    res.end(body === undefined || req.method === 'HEAD' ? '' : JSON.stringify(body));
  };
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    try {
      if (req.method === 'OPTIONS') return send(204);
      const raw = Buffer.concat(chunks);
      const p = url.pathname;
      if (p.startsWith('/img/')) {
        const f = path.join(__dirname, 'img', path.basename(p));
        if (!fs.existsSync(f)) return send(404);
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        return res.end(fs.readFileSync(f));
      }
      if (p.startsWith('/storage/v1/object/')) {
        const key = p.replace('/storage/v1/object/', '').replace(/^public\//, '');
        if (req.method === 'GET') {
          if (!files.has(key)) return send(404);
          res.writeHead(200, { 'Content-Type': 'image/jpeg' });
          return res.end(files.get(key));
        }
        if (req.method === 'DELETE') return send(200, []);
        files.set(key, raw);
        return send(200, { Key: key });
      }
      const body = raw.length ? JSON.parse(raw.toString()) : undefined;
      if (p.startsWith('/rest/v1/rpc/')) return send(200, rpc(p.split('/').pop(), body));
      const table = p.replace('/rest/v1/', '');
      if (!db[table]) return send(404, { message: '未対応の表: ' + table });
      const q = url.searchParams;
      const prefer = req.headers.prefer || '';
      let rows;
      if (req.method === 'GET' || req.method === 'HEAD') {
        rows = filterRows(table, q);
      } else if (req.method === 'POST') {
        const keys = (q.get('on_conflict') || 'id').split(',');
        rows = [].concat(body).map((input) => {
          const old = prefer.includes('merge-duplicates') &&
            db[table].find((r) => keys.every((k) => r[k] === input[k]));
          if (old) return Object.assign(old, input);
          const row = { id: id(), created_at: now(), updated_at: now(), ...input };
          db[table].push(row);
          return row;
        });
      } else if (req.method === 'PATCH') {
        rows = filterRows(table, q).map((r) => Object.assign(r, body));
      } else if (req.method === 'DELETE') {
        rows = filterRows(table, q);
        db[table].splice(0, db[table].length, ...db[table].filter((r) => !rows.includes(r)));
      }
      const count = { 'Content-Range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` };
      const reading = req.method === 'GET' || req.method === 'HEAD';
      if (!reading && !prefer.includes('return=representation')) return send(204, undefined, count);
      const out = shape(rows, q);
      if ((req.headers.accept || '').includes('vnd.pgrst.object')) {
        if (out.length !== 1) return send(406, { code: 'PGRST116', message: 'no rows', details: `${out.length} rows` });
        return send(200, out[0], count);
      }
      send(req.method === 'POST' ? 201 : 200, out, count);
    } catch (e) {
      console.error('[mock]', req.method, req.url, e.message);
      send(500, { message: e.message });
    }
  });
});

server.listen(DB_PORT, '127.0.0.1', () => {
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${DB_PORT}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-anon',
    SUPABASE_SERVICE_ROLE_KEY: 'local-service',
    NEXT_TELEMETRY_DISABLED: '1',
  };
  const next = spawn(process.execPath,
    [path.join(APP, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-H', '127.0.0.1', '-p', String(APP_PORT)],
    { cwd: APP, env, stdio: 'inherit' });
  next.on('exit', (c) => process.exit(c ?? 0));
});
