/** 버튼과 휠로 바꿀 수 있는 배율 (4.1.6) */
const MIN = 0.25;
const MAX = 2;
/** 한눈에 보기로만 내려가는 가장 작은 배율 */
const FIT_MIN = 0.05;

/** 버튼과 휠로 바꾼 배율. 한눈에 보기로 25%보다 작아졌으면 축소해도 갑자기 커지지 않게 그대로 둠 */
export const changeZoom = (now: number, next: number): number => Math.min(MAX, Math.max(Math.min(MIN, now), Math.round(next * 100) / 100));

interface Size {
  width: number;
  height: number;
}

/** 모든 화면이 지도 칸에 들어가는 배율. 화면이 많으면 25%보다 작아질 수 있고, 100%보다 커지지는 않음 */
export function fitZoom(map: Size, box: Size): number {
  const zoom = Math.min(box.width / map.width, box.height / map.height, 1);
  // 반올림으로 지도 칸을 넘지 않게 내림
  return Math.max(FIT_MIN, Math.floor(zoom * 100) / 100);
}