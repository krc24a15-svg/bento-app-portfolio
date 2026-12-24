'use client';

import { formatDeadline, Schedule } from '@/utils/schedule';
import { useT } from '@/app/_lib/i18n/useT';
import { translateDate } from '@/app/_lib/dateLabel';

type Props = {
  schedule: Schedule;
  prevSchedule: Schedule | null;
  nextSchedule: Schedule | null;
  onNavigate: (isoDate: string) => void;
};

function dayPart(s: Schedule): string {
  return String(Number(s.isoDate.slice(8, 10)));
}

// "(金)" の部分。曜日は Schedule.date が持っているのでそこから取る。
function weekdayPart(s: Schedule): string {
  return s.date.split(' ')[1] ?? '';
}

export function DayHeroNav({ schedule, prevSchedule, nextSchedule, onNavigate }: Props) {
  const t = useT();

  const dayOfMonth = dayPart(schedule);
  const dayName = weekdayPart(schedule);

  return (
    <>
      <div className="md-hero">
        <button
          className="md-jump"
          aria-label={prevSchedule ? t('{date} を見る', { date: translateDate(prevSchedule.date, t) }) : t('前の日はありません')}
          disabled={!prevSchedule}
          onClick={() => prevSchedule && onNavigate(prevSchedule.isoDate)}
        >
          <span className="dt">
            {prevSchedule ? dayPart(prevSchedule) : ''}
            {prevSchedule && <span className="wd">{weekdayPart(prevSchedule)}</span>}
          </span>
          <span className="ar">◀</span>
        </button>

        <div className="md-hero-c">
          <h1>
            {dayOfMonth}
            <span style={{ fontSize: '.45em', marginLeft: '.12em' }}>{dayName}</span>
          </h1>

          <svg className="md-underline" viewBox="0 0 220 11">
            <path d="M4,7 Q54,2 110,6 T216,4" />
          </svg>
        </div>

        <button
          className="md-jump"
          aria-label={nextSchedule ? t('{date} を見る', { date: translateDate(nextSchedule.date, t) }) : t('次の日はありません')}
          disabled={!nextSchedule}
          onClick={() => nextSchedule && onNavigate(nextSchedule.isoDate)}
        >
          <span className="ar">▶</span>
          <span className="dt">
            {nextSchedule ? dayPart(nextSchedule) : ''}
            {nextSchedule && <span className="wd">{weekdayPart(nextSchedule)}</span>}
          </span>
        </button>
      </div>

      <p className="md-dl">
        {t('受付は')} <b>{translateDate(formatDeadline(schedule.isoDate), t)}</b> {t('まで')}
      </p>

    </>
  );
}
