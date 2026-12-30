import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { RunMode, RunStatus } from '../project/projectApi';

/** 구조 파악 API. 주소와 필드는 개발 명세서의 CRAWL과 같음 */

export interface CrawlRun {
  crawlRunId: number;
  status: RunStatus;
  mode: RunMode;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  requestedBy: string;
  errorMessage: string | null;
  /** 찾은 화면 수와 API 수. 완료된 실행에만 있음 */
  screenTotal: number | null;
  endpointTotal: number | null;
}

/** 실행 기록. 최근 실행이 맨 위 (CRAWL-002) */
export const useCrawlRuns = (projectId: number) =>
  useQuery({
    queryKey: ['projects', String(projectId), 'crawl-runs'],
    queryFn: () => api.get<{ runs: CrawlRun[] }>(`/projects/${projectId}/crawl-runs`).then((d) => d.runs),
  });

/** 구조 파악 시작 (CRAWL-001). confirmedTargetUrl은 확인창에서 사용자가 확인한 주소 */
export function useStartCrawl(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { mode: RunMode; confirmedTargetUrl: string }) => api.post<{ crawlRunId: number }>(`/projects/${projectId}/crawl-runs`, body),
    // 실패해도 다시 부름. 주소가 바뀌었거나 이미 도는 실행이 있어서 거절된 것일 수 있음
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}
