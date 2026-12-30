import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

/** 프로젝트 API. 기능마다 이 파일처럼 타입과 훅을 한 곳에 모은다. 주소와 필드는 개발 명세서의 PROJ와 같다. */

export type RunMode = 'SAFE' | 'FULL';
export type RunStatus = 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED' | 'CANCELED';

export interface ProjectSummary {
  projectId: number;
  name: string;
  targetBaseUrl: string;
  currentCrawlRunId: number | null;
  latestRun: { crawlRunId: number; status: RunStatus; createdAt: string } | null;
  createdAt: string;
}

export interface Project {
  projectId: number;
  name: string;
  targetBaseUrl: string;
  excludedPaths: string[];
  defaultRunMode: RunMode;
  currentCrawlRunId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewProject {
  name: string;
  targetBaseUrl: string;
  excludedPaths: string[];
  defaultRunMode: RunMode;
  roles: { displayName: string; accounts: { alias: string; loginId: string; password: string; isDisposable: boolean }[] }[];
}

export const useProjects = () =>
  useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get<{ projects: ProjectSummary[] }>('/projects').then((d) => d.projects),
  });

export const useProject = (projectId: string) =>
  useQuery({ queryKey: ['projects', projectId], queryFn: () => api.get<Project>(`/projects/${projectId}`) });

export interface Role {
  roleId: number;
  displayName: string;
  isAnonymous: boolean;
  /** 비로그인은 빈 배열. 비밀번호는 오지 않음 */
  accounts: { accountId: number; alias: string; loginId: string; isDisposable: boolean }[];
}

/** 직급 순서로 오고 비로그인이 마지막 (PROJ-007) */
export const useRoles = (projectId: string) =>
  useQuery({
    queryKey: ['projects', projectId, 'roles'],
    queryFn: () => api.get<{ roles: Role[] }>(`/projects/${projectId}/roles`).then((d) => d.roles),
  });

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NewProject) => api.post<{ projectId: number }>('/projects', body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}

/** 실행한 적이 없으면 구조 파악 탭, 있으면 대시보드로 간다 (2.1.2) */
export const projectHome = (p: ProjectSummary) => `/projects/${p.projectId}${p.latestRun ? '' : '/crawl'}`;

export const MODE_LABEL: Record<RunMode, string> = { SAFE: '안전 모드', FULL: '전체 실행 모드' };
