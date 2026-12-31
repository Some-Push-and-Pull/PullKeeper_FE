import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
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

/** 진행 단계. 이름은 개발 명세서 C.6과 같음 */
export type Phase = 'fingerprint' | 'discover' | 'crawl' | 'disposable' | 'normalize' | 'replay' | 'destructive' | 'report';

export interface CrawlRunDetail extends Pick<CrawlRun, 'crawlRunId' | 'status' | 'mode' | 'createdAt' | 'startedAt' | 'finishedAt' | 'errorMessage'> {
  /** 앞에서 기다리는 실행 수. 0이면 다음 차례이고, 대기 중이 아니면 null */
  queuePosition: number | null;
  /** 엔진이 첫 진행 상황을 적기 전에는 null */
  progress: {
    phase: Phase;
    elapsedSec: number;
    roles: { roleId: number; state: 'WAITING' | 'RUNNING' | 'DONE' | 'FAILED'; screenCount: number }[];
  } | null;
  /** 진단 범위 밖이라 막은 주소와 횟수 */
  blockedHosts: { host: string; count: number }[];
}

/** 아직 끝나지 않은 실행 */
export const isActive = (status: RunStatus) => status === 'QUEUED' || status === 'RUNNING';

/** 실행 기록. 최근 실행이 맨 위 (CRAWL-002) */
export const useCrawlRuns = (projectId: number) =>
  useQuery({
    queryKey: ['projects', String(projectId), 'crawl-runs'],
    queryFn: () => api.get<{ runs: CrawlRun[] }>(`/projects/${projectId}/crawl-runs`).then((d) => d.runs),
  });

/** 실행 하나의 상태와 진행 상황 (CRAWL-003). 끝날 때까지 3초마다 다시 부름. run은 실행 기록에서 고른 줄, isCurrent는 프로젝트의 마지막 성공 실행인지 */
export function useCrawlRun(run: CrawlRun, isCurrent: boolean) {
  const queryClient = useQueryClient();
  // 실행 기록이나 프로젝트가 아직 옛 내용인지. 완료된 최근 실행은 늘 마지막 성공 실행임
  const isBehind = (status: RunStatus) => status !== run.status || (status === 'DONE' && !isCurrent);
  const detail = useQuery({
    queryKey: ['crawl-runs', run.crawlRunId],
    queryFn: () => api.get<CrawlRunDetail>(`/crawl-runs/${run.crawlRunId}`),
    refetchInterval: (query) => {
      const status = query.state.data?.status ?? run.status;
      // 다시 부르다 실패했을 수 있으므로 옛 내용이면 맞을 때까지 계속 부름
      return (isActive(status) || isBehind(status)) && 3000;
    },
  });
  const behind = !!detail.data && isBehind(detail.data.status);
  // 상태가 바뀌면 실행 기록, 시작 버튼, API 시각화 탭, 프로젝트 목록도 함께 바뀌게 다시 부름
  useEffect(() => {
    if (behind) queryClient.invalidateQueries({ queryKey: ['projects'] });
  }, [queryClient, behind, detail.dataUpdatedAt]);
  return detail;
}

/** 구조 파악 시작 (CRAWL-001). confirmedTargetUrl은 확인창에서 사용자가 확인한 주소 */
export function useStartCrawl(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { mode: RunMode; confirmedTargetUrl: string }) => api.post<{ crawlRunId: number }>(`/projects/${projectId}/crawl-runs`, body),
    // 실패해도 다시 부름. 주소가 바뀌었거나 이미 도는 실행이 있어서 거절된 것일 수 있음
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}
