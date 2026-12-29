import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { holidayName, japaneseHolidays } from '../utils/holidays.ts';

describe('holidayName（日本の祝日）', () => {
  it('日付で決まる祝日', () => {
    assert.equal(holidayName('2027-01-01'), '元日');
    assert.equal(holidayName('2027-02-11'), '建国記念の日');
    assert.equal(holidayName('2026-11-23'), '勤労感謝の日');
  });

  it('第○月曜日の祝日', () => {
    assert.equal(holidayName('2027-01-11'), '成人の日');
    assert.equal(holidayName('2026-07-20'), '海の日');
    assert.equal(holidayName('2026-10-12'), 'スポーツの日');
  });

  it('春分・秋分の日', () => {
    assert.equal(holidayName('2026-03-20'), '春分の日');
    assert.equal(holidayName('2026-09-23'), '秋分の日');
  });

  it('日曜と重なったら振替休日（連休のあとにずれる）', () => {
    // 2026年は憲法記念日（5/3）が日曜。5/4・5/5 も祝日なので 5/6 が振替休日
    assert.equal(holidayName('2026-05-06'), '振替休日');
    // 2027年の春分の日（3/21）は日曜
    assert.equal(holidayName('2027-03-22'), '振替休日');
  });

  it('祝日にはさまれた日は国民の休日', () => {
    // 2026年は敬老の日 9/21（月）と秋分の日 9/23（水）のあいだ
    assert.equal(holidayName('2026-09-22'), '国民の休日');
  });

  it('祝日でない日は null', () => {
    assert.equal(holidayName('2026-12-28'), null);
    assert.equal(holidayName('2027-01-04'), null);
  });

  it('2026年の祝日は18日（振替休日・国民の休日を含む）', () => {
    assert.equal(japaneseHolidays(2026).size, 18);
  });
});
