import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { generateUpcomingSchedules, Schedule } from '@/utils/schedule';
import { fetchMenuOverrides } from '@/app/_lib/menuOverrides';
import { fetchBentoGroups, Bento } from '../../_lib/menu';

/**
 * 指定した受取日のお品書きデータ。
 *
 * schedules には休業日・締切済みの平日も含まれる。実際に予約できる日だけの
 * 一覧（availableSchedules）は前後の日付ナビ・0件判定・リダイレクト先の
 * どれにも共通して使うので、ここで1回だけ作る。
 */
export function useDayMenu(isoDate: string) {
  const router = useRouter();

  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [bentoGroups, setBentoGroups] = useState<Record<string, Bento[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initData = async () => {
      try {
        // 献立の指定は休業日と必ずセットで渡す。
        // 片方だけだと、画面ごとに違う献立が出てしまう。
        const [groupsData, closedData, overrides] = await Promise.all([
          fetchBentoGroups(),
          supabase.from('closed_dates').select('date'),
          fetchMenuOverrides(),
        ]);

        setBentoGroups(groupsData);

        const closedList =
          !closedData.error && closedData.data
            ? closedData.data.map((row: { date: string }) => row.date)
            : [];

        // 販売が続いているあいだの日を、休業日・締切済みも含めて返す
        // （最大4件／長期休業に当たったらそこで打ち切り）。
        // 実際に予約できるかは各要素の isAvailable で判定する。
        setSchedules(generateUpcomingSchedules(closedList, overrides));
      } catch (e) {
        console.error('データ読み込みエラー:', e);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, []);

  // 表示中の日付が「予約できる日」として見つかるか。
  // schedules には休業日・締切済みの平日も入っているので、
  // 見つかっても isAvailable が false なら予約できない扱いにする
  // （URLを直接叩いて休業日を開かれた場合も同じ）。
  const schedule = schedules?.find((s) => s.isoDate === isoDate && s.isAvailable) ?? null;

  const availableSchedules = useMemo(
    () => schedules?.filter((s) => s.isAvailable) ?? [],
    [schedules]
  );

  // スケジュール外（休業日／窓の外）の日付を開いた場合のリダイレクト
  useEffect(() => {
    if (loading) return;
    if (schedules === null) return;

    // 現在の日付が予約可能
    if (schedule !== null) return;

    // 予約可能日が1つも無い場合は、ここでは何もしない。
    // 黙って /dashboard へ流すと理由が分からないまま放り出されるので、
    // 呼び出し側で「予約を受け付けていません」の画面を出す。
    if (availableSchedules.length === 0) return;

    // 予約可能な最初の日へ
    router.replace(`/menu/${availableSchedules[0].isoDate}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, schedules, schedule, availableSchedules]);

  const scheduleIndex = availableSchedules.findIndex((s) => s.isoDate === isoDate);

  const prevSchedule = scheduleIndex > 0 ? availableSchedules[scheduleIndex - 1] : null;

  // scheduleIndex は availableSchedules の中での位置なので、
  // 前後の日も必ず availableSchedules から取ること。
  // schedules（休業日・締切済みも入っている方）から取ると、
  // 手前の日が1つでも落ちた瞬間に添字がずれて
  // 「次の日」が自分自身を指し、そこから進めなくなる。
  const nextSchedule =
    scheduleIndex >= 0 && scheduleIndex < availableSchedules.length - 1
      ? availableSchedules[scheduleIndex + 1]
      : null;

  const bentos = schedule ? bentoGroups[schedule.group] ?? [] : [];

  return {
    loading,
    schedules,
    schedule,
    availableSchedules,
    prevSchedule,
    nextSchedule,
    bentos,
  };
}
