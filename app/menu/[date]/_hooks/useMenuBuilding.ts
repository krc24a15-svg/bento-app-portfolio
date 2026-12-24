'use client';

import { useEffect, useMemo } from 'react';
import { useOrder } from '@/context/OrderContext';
import { getClosedBuildings } from '@/app/confirm/_lib/buildingRules';


export function useMenuBuilding(isoDate: string) {
  const { building, setBuilding } = useOrder();

  /** その日に受け取りが無い号館（金曜の5号館など） */
  const closedBuildings = useMemo(
    () => (isoDate ? getClosedBuildings([isoDate]) : []),
    [isoDate]
  );

  // 受け取りが無い号館が選ばれたままになるのを防ぐ。
  // 木曜に5号館を選んでから金曜へ移った場合など。
  // 選び直してもらうので、黙って別の号館に変えたりはしない。
  useEffect(() => {
    if (building && closedBuildings.includes(building)) {
      setBuilding('');
    }
  }, [building, closedBuildings, setBuilding]);

  return {
    building,
    setBuilding,
    closedBuildings,
    /** 号館が決まっているか。決まっていないとカートに入れられない */
    buildingChosen: building !== '' && !closedBuildings.includes(building),
  };
}
