// utils/schedule.ts のテスト。npm test で動く（Node.js の組み込みのテスト機能を使う）。
//
// 献立のローテーションと締切は、生徒の画面・注文API・管理画面のすべてが同じ関数を使う。
// ここが1日ずれると、違う弁当が並んだり、予約できるはずの日が消えたりするので、
// 決まりごとを1つずつ「この入力なら、この答え」の形で残しておく。

import { afterEach, describe, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateUpcomingSchedules,
  getAdminPickupDates,
  getGroupForDate,
  getOrderDeadline,
  getTodayIsoInJst,
  isOrderable,
  type MenuOverride,
} from '../utils/schedule.ts';

/** 'YYYY-MM-DD' の献立グループ */
const groupOf = (iso: string, closed: string[] = [], overrides: MenuOverride[] = []) =>
  getGroupForDate(new Date(`${iso}T00:00:00Z`), closed, overrides);

/** 日本時間の 'YYYY-MM-DDTHH:mm:ss' を Date にする */
const jst = (local: string) => new Date(Date.parse(`${local}+09:00`));

/** 時計を日本時間のその時刻に止める（「今日」を使う関数のため） */
const freezeAt = (local: string) => {
  mock.timers.enable({ apis: ['Date'], now: jst(local).getTime() });
};

/** 予約できる日の一覧を「12-25C」「12-28×D」（×＝受付終了）の形にする */
const summarize = (closed: string[] = []) =>
  generateUpcomingSchedules(closed).map(
    (s) => `${s.isoDate.slice(5)}${s.isAvailable ? '' : '×'}${s.group}`
  );

afterEach(() => mock.timers.reset());

describe('献立のローテーション（getGroupForDate）', () => {
  test('基準日 2026/4/1 は A で、平日ごとに A→B→C→D→E→A と進む', () => {
    assert.equal(groupOf('2026-04-01'), 'A'); // 水
    assert.equal(groupOf('2026-04-02'), 'B'); // 木
    assert.equal(groupOf('2026-04-03'), 'C'); // 金
    assert.equal(groupOf('2026-04-08'), 'A'); // 5販売日でひと回り
  });

  test('土日は数えない（金曜の次の月曜は1つだけ進む）', () => {
    assert.equal(groupOf('2026-04-03'), 'C'); // 金
    assert.equal(groupOf('2026-04-06'), 'D'); // 月
  });

  test('休みの日を入れると、その後ろが1つずつずれる', () => {
    assert.equal(groupOf('2026-04-03'), 'C');
    assert.equal(groupOf('2026-04-03', ['2026-04-02']), 'B');
  });

  test('献立を指定した日から数え直し、それより前の日は変わらない', () => {
    const overrides = [{ date: '2026-04-06', group: 'A' }];
    assert.equal(groupOf('2026-04-03', [], overrides), 'C'); // 指定より前
    assert.equal(groupOf('2026-04-06', [], overrides), 'A'); // 指定した日
    assert.equal(groupOf('2026-04-07', [], overrides), 'B'); // その次
  });

  test('指定が複数あるときは、その日以前でいちばん近い指定を使う', () => {
    const overrides = [
      { date: '2026-04-06', group: 'A' },
      { date: '2026-04-08', group: 'D' },
    ];
    assert.equal(groupOf('2026-04-07', [], overrides), 'B');
    assert.equal(groupOf('2026-04-09', [], overrides), 'E');
  });
});

describe('受付の締切（受け取りの前日 13:20）', () => {
  test('締切の時刻は前日の 13:20（日本時間）', () => {
    assert.equal(getOrderDeadline('2026-12-25')?.toISOString(), jst('2026-12-24T13:20:00').toISOString());
  });

  test('13:19 までは予約できて、13:20 になったらできない', () => {
    assert.equal(isOrderable('2026-12-25', jst('2026-12-24T13:19:59')), true);
    assert.equal(isOrderable('2026-12-25', jst('2026-12-24T13:20:00')), false);
  });

  test('日付の形がおかしいときは、締切なし・予約できない扱い', () => {
    assert.equal(getOrderDeadline('2026/12/25'), null);
    assert.equal(isOrderable('おかしい日付', jst('2026-12-24T09:00:00')), false);
  });
});

describe('日本時間の「今日」（getTodayIsoInJst）', () => {
  test('日本時間の深夜0時台でも、前の日にならない', () => {
    // 協定世界時ではまだ 12/24 の 15:30。サーバーの時計がどちらでも 12/25 になること
    assert.equal(getTodayIsoInJst(jst('2026-12-25T00:30:00')), '2026-12-25');
  });
});

describe('予約できる日の一覧（generateUpcomingSchedules）', () => {
  test('明日から、予約できる販売日を4日ぶん並べる（土日は飛ばす）', () => {
    freezeAt('2026-12-24T10:00:00'); // 木
    assert.deepEqual(summarize(), ['12-25C', '12-28D', '12-29E', '12-30A']);
  });

  test('締切を過ぎた日は「受付終了」として残し、4日ぶんには数えない', () => {
    freezeAt('2026-12-24T14:00:00');
    assert.deepEqual(summarize(), ['12-25×C', '12-28D', '12-29E', '12-30A', '12-31B']);
  });

  test('間の平日の休みは「休み」として見せ、その後ろの献立はずれる', () => {
    freezeAt('2026-12-24T10:00:00');
    assert.deepEqual(summarize(['2026-12-28']), ['12-25C', '12-28×D', '12-29D', '12-30E', '12-31A']);
  });

  test('7日以上あく長い休み（冬休みなど）の先は出さない', () => {
    freezeAt('2026-12-24T10:00:00');
    const winterBreak = [
      '2026-12-25', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
      '2027-01-01', '2027-01-04', '2027-01-05',
    ];
    assert.deepEqual(summarize(winterBreak), []);
  });
});

describe('管理画面の受取日（getAdminPickupDates）', () => {
  test('今日と、締切を過ぎた日も含める（発注・受け渡しは締切のあとの作業）', () => {
    freezeAt('2026-12-24T14:00:00');
    assert.deepEqual(getAdminPickupDates(), [
      '2026-12-24', '2026-12-25', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
    ]);
  });

  test('今日が土日なら、今日は入れない', () => {
    freezeAt('2026-12-26T10:00:00'); // 土
    assert.equal(getAdminPickupDates()[0], '2026-12-28');
  });

  test('休みの日は入れない', () => {
    freezeAt('2026-12-24T10:00:00');
    assert.equal(getAdminPickupDates(['2026-12-25']).includes('2026-12-25'), false);
  });
});
