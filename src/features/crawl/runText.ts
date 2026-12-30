/** 서버 시각(2026-12-28T10:00:00)을 분까지만 표시 */
export const toMinute = (time: string) => time.slice(0, 16).replace('T', ' ');

/** 시작부터 끝까지 걸린 시간. 예: 20분 55초 */
export function duration(startedAt: string, finishedAt: string): string {
  const seconds = Math.max(0, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000));
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes}분 ${seconds % 60}초` : `${seconds}초`;
}
