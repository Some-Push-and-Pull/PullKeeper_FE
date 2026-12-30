import type { ProjectSummary, RunStatus } from './projectApi';

/** 프로젝트 대시보드의 진행 과정 (2.1.6) */
export interface Step {
  label: string;
  state: '시작 전' | '진행 중' | '완료' | '실패' | '볼 수 있음' | '준비 중';
}

const LATER = ['수동 진단', '자동 진단', '증적 관리', '보고서 생성'];

/** 구조 파악의 상태는 가장 최근 실행으로 정함. 다시 돌리다 실패해도 앞에 성공한 실행이 있으면 완료 */
function crawlState(latest: RunStatus | undefined, hasResult: boolean): Step['state'] {
  if (latest === 'QUEUED' || latest === 'RUNNING') return '진행 중';
  if (hasResult) return '완료';
  return latest === 'FAILED' ? '실패' : '시작 전';
}

/** latest는 가장 최근 실행의 상태, hasResult는 성공한 실행이 있는지 */
export const stepsOf = (latest: RunStatus | undefined, hasResult: boolean): Step[] => [
  { label: '구조 파악', state: crawlState(latest, hasResult) },
  { label: 'API 시각화', state: hasResult ? '볼 수 있음' : '시작 전' },
  ...LATER.map((label): Step => ({ label, state: '준비 중' })),
];

/** 대시보드 위쪽 버튼의 글자와 여는 탭. hasRun은 한 번이라도 실행했는지 */
export const startLink = ({ projectId, currentCrawlRunId }: Pick<ProjectSummary, 'projectId' | 'currentCrawlRunId'>, hasRun: boolean) => ({
  label: hasRun ? '진단 이어서 하기' : '진단 시작하기',
  to: `/projects/${projectId}/${currentCrawlRunId ? 'map' : 'crawl'}`,
});
