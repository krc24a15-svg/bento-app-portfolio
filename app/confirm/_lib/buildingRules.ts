
const CLOSED_BUILDINGS_BY_DAY: Record<number, string[]> = {
  5: ['5号館'],
};

/** 'YYYY-MM-DD' の曜日（日本時間の暦日として）。読めなければ null */
function dayOfWeek(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());

  if (!match) {
    return null;
  }

  // utils/schedule.ts と同じく、Date.UTC で組み立てて getUTCDay で読む
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  ).getUTCDay();
}

/** その受取日に、その号館で受け取れるか */
export function isBuildingOpenOn(building: string, isoDate: string): boolean {
  const dow = dayOfWeek(isoDate);

  if (dow === null) {
    return true;
  }

  return !(CLOSED_BUILDINGS_BY_DAY[dow] ?? []).includes(building);
}

/** 受取日のどれか1日でも受け取れない号館の一覧 */
export function getClosedBuildings(isoDates: string[]): string[] {
  const closed = new Set<string>();

  for (const isoDate of isoDates) {
    const dow = dayOfWeek(isoDate);

    for (const b of dow === null ? [] : CLOSED_BUILDINGS_BY_DAY[dow] ?? []) {
      closed.add(b);
    }
  }

  return Array.from(closed);
}
