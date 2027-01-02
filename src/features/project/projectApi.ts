import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, send } from '../../api/client';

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

/** 고칠 수 있는 기본 정보 (PROJ-004) */
export type ProjectInfo = Omit<NewProject, 'roles'>;

/** 역할과 계정 저장 (PROJ-006). 번호가 없으면 새로 만들고, 목록에서 빠진 것은 지움. password가 없으면 저장된 것을 그대로 씀 */
export interface RoleSave {
  roleId?: number;
  displayName: string;
  accounts: { accountId?: number; alias: string; loginId: string; password?: string; isDisposable: boolean }[];
}

/** 프로젝트 설정 저장 (2.1.3). 기본 정보와 역할의 주소가 달라 차례로 보냄. 바뀌지 않은 쪽은 비워 둠 */
export function useSaveSettings(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ info, roles, onInfoSaved }: { info?: Partial<ProjectInfo>; roles?: RoleSave[]; onInfoSaved: () => void }) => {
      if (info) {
        await api.patch(`/projects/${projectId}`, info);
        onInfoSaved();
      }
      if (roles) await api.put(`/projects/${projectId}/roles`, { roles });
    },
    // 새 역할의 번호까지 다시 받은 뒤에 끝남. 기본 정보만 저장되고 실패했을 수도 있어 실패해도 다시 받음
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  });
}

/** 프로젝트 삭제 (PROJ-005). 답에 본문이 없어도 되게 send를 씀 */
export function useDeleteProject(projectId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => send('DELETE', `/projects/${projectId}`),
    onSuccess: () => {
      // 지운 프로젝트를 다시 부르지 않게 목록만 다시 받음
      queryClient.removeQueries({ queryKey: ['projects', String(projectId)] });
      queryClient.invalidateQueries({ queryKey: ['projects'], exact: true });
    },
    // 그사이 구조 파악이 시작돼 거절됐을 수 있어 실행 기록을 다시 받음
    onError: () => queryClient.invalidateQueries({ queryKey: ['projects', String(projectId), 'crawl-runs'] }),
  });
}

/** 실행한 적이 없으면 구조 파악 탭, 있으면 대시보드로 간다 (2.1.2) */
export const projectHome = (p: ProjectSummary) => `/projects/${p.projectId}${p.latestRun ? '' : '/crawl'}`;

export const MODE_LABEL: Record<RunMode, string> = { SAFE: '안전 모드', FULL: '전체 실행 모드' };