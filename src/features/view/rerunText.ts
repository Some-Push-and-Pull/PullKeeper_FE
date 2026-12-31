import { ApiError } from '../../api/client';
import type { CrawlRunDetail } from '../crawl/crawlApi';
import { queueText } from '../crawl/runText';
import type { DiffEndpoint, RunDiff } from './viewApi';

/** 다시 탐색(4.5.2)의 안내 문구 */

/** 도는 동안의 안내. 순서를 기다리는 실행은 아직 탐색을 시작하지 않은 것을 알림 */
export function progressText({ status, queuePosition }: Pick<CrawlRunDetail, 'status'> & { queuePosition?: number | null }): string {
  const now = status === 'QUEUED' ? `다시 탐색을 기다리고 있습니다. ${queueText(queuePosition)}` : '다시 탐색하고 있습니다.';
  return `${now} 끝날 때까지 이전 결과를 보여 줍니다.`;
}

export const endpointText = ({ method, pathTemplate }: Pick<DiffEndpoint, 'method' | 'pathTemplate'>) => `${method} ${pathTemplate}`;

/** 달라진 것의 종류마다 이름과 내용. 달라진 것이 없는 종류는 뺌 */
export const changesOf = (diff: RunDiff) =>
  [
    { label: '새로 찾은 화면', short: '새 화면', items: diff.addedScreens },
    { label: '없어진 화면', short: '없어진 화면', items: diff.removedScreens },
    { label: '새로 찾은 API', short: '새로 찾음', items: diff.addedEndpoints.map(endpointText) },
    { label: '없어진 API', short: '없어짐', items: diff.removedEndpoints.map(endpointText) },
  ].filter((c) => c.items.length);

/** 끝난 뒤의 안내. 비교할 앞 실행이 없으면 null */
export function diffText(diff: RunDiff): string | null {
  if (diff.baseRunId === null) return null;
  if (diff.isTargetChanged) return '대상 URL이 바뀌어 비교하지 않았습니다.';
  const changes = changesOf(diff);
  if (!changes.length) return '달라진 화면과 API가 없습니다.';
  const counts = changes.map((c) => `${c.label} ${c.items.length}개`).join(', ');
  return diff.isModeChanged ? `${counts}. 실행 모드가 달라 차이가 클 수 있습니다.` : counts;
}

/** 비교 API(T78)가 아직 없는 서버는 404로 답함. 이때는 오류 대신 안내를 보이지 않음 */
export const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404;
