import type { CrawlRun, Phase } from './crawlApi';

/** 진행 단계의 순서와 화면에 보이는 이름 (C.6). fullOnly는 안전 모드에서 실행하지 않는 단계 */
export const PHASES: { phase: Phase; label: string; fullOnly?: boolean }[] = [
  { phase: 'fingerprint', label: '사이트 유형 확인' },
  { phase: 'discover', label: '주소 후보 모으기' },
  { phase: 'crawl', label: '역할별 화면 둘러보기' },
  { phase: 'disposable', label: '상태 변경 동작 실행', fullOnly: true },
  { phase: 'normalize', label: '화면과 API 정리' },
  { phase: 'replay', label: '역할별 권한 확인' },
  { phase: 'destructive', label: '삭제 동작 실행', fullOnly: true },
  { phase: 'report', label: '결과 저장' },
];

/** 서버 시각(2026-12-28T10:00:00)을 분까지만 표시 */
export const toMinute = (time: string) => time.slice(0, 16).replace('T', ' ');

/** 초를 분과 초로 표시. 예: 20분 55초 */
export function minutes(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return whole < 60 ? `${whole}초` : `${Math.floor(whole / 60)}분 ${whole % 60}초`;
}

/** 시작부터 끝까지 걸린 시간 */
export const duration = (startedAt: string, finishedAt: string) => minutes((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000);

/** 대기 중인 실행의 안내 (2.4.2). 0이면 다음 차례이고, 순서를 받기 전에는 수를 적지 않음 */
export function queueText(ahead?: number | null): string {
  if (ahead == null) return '차례가 되면 자동으로 시작합니다.';
  return `${ahead > 0 ? `앞에 ${ahead}개 실행이 있습니다.` : '다음 차례입니다.'} 앞 실행이 끝나면 자동으로 시작합니다.`;
}

/** 실행 번호 옆에 적는 시각. 끝난 실행은 시작부터 끝까지, 도는 실행은 지난 시간을 적음 */
export function runTime({ createdAt, startedAt, finishedAt }: Pick<CrawlRun, 'createdAt' | 'startedAt' | 'finishedAt'>, elapsedSec?: number): string {
  if (!startedAt) return `시작 누름 ${createdAt.slice(11, 16)}`;
  if (!finishedAt) return `시작 ${startedAt.slice(11, 16)}${elapsedSec == null ? '' : `, 지난 시간 ${minutes(elapsedSec)}`}`;
  // 날을 넘긴 실행은 끝난 시각에도 날짜를 적음
  const end = startedAt.slice(0, 10) === finishedAt.slice(0, 10) ? finishedAt.slice(11, 16) : toMinute(finishedAt);
  return `${toMinute(startedAt)}부터 ${end}까지, ${duration(startedAt, finishedAt)}`;
}
