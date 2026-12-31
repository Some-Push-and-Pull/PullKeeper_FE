import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, send } from '../../api/client';
import { fileNameOf, saveFile } from './exportFile';

/** API 시각화(4장)의 조회 API. 주소와 필드는 개발 명세서의 VIEW와 동일 */

export type CollectSource = 'BROWSER' | 'PROBE' | 'API_DOC' | 'MANUAL' | 'KATANA';
export type AccessResult = 'ALLOWED' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'UNKNOWN';
export type UnknownReason = 'NOT_SENT' | 'BAD_VALUE' | 'NOT_FOUND' | 'SERVER_ERROR' | 'LOGIN_FAILED';
export type RecordState = 'FULL' | 'REQUEST_ONLY' | 'ADDRESS_ONLY';
export type TriggerKind = 'ENTRY' | 'CLICK' | 'SUBMIT' | 'LOGIN';

export interface RoleSummary {
  roleId: number;
  displayName: string;
  enteredScreens: number;
  /** 로그인에 실패한 역할은 null */
  allowedEndpoints: number | null;
  loginFailed: boolean;
}

export interface RunSummary {
  /** 처음 열 때 고를 역할. 직급이 가장 높은 역할 */
  defaultRoleId: number;
  screenTotal: number;
  endpointTotal: number;
  sources: CollectSource[];
  /** 직급이 높은 순서. 비로그인은 맨 뒤 */
  roles: RoleSummary[];
}

export type ScreenAccess = 'ENTERED' | 'DENIED' | 'LOGIN_REDIRECT' | 'UNKNOWN';

export interface ScreenView {
  roleId: number;
  access: ScreenAccess;
  isEstimated: boolean;
  /** 판정하지 못한 이유. 화면에 그대로 보여 줄 글자 */
  unknownReason: string | null;
  allowedEndpoints: number;
  allRequestsFailed: boolean;
  hasCapture: boolean;
}

export interface ScreenSummary {
  screenId: number;
  routeTemplate: string;
  name: string | null;
  segmentCount: number;
  sortKey: string;
  endpointTotal: number;
  views: ScreenView[];
}

/** 화면 이동 하나 (VIEW-003). 출발, 도착, 메뉴 여부, 리다이렉트 여부가 같으면 하나로 합쳐져 옴 */
export interface ScreenEdge {
  fromScreenId: number;
  toScreenId: number;
  /** 이 이동을 기록한 역할 */
  roleIds: number[];
  viaGlobalMenu: boolean;
  /** 로그인 화면이나 권한 없음 화면으로 넘어간 것 */
  isRedirect: boolean;
}

export interface ScreenEndpoint {
  endpointId: number;
  isCommon: boolean;
  triggers: TriggerKind[];
}

/** 화면 상세에만 있는 역할별 진입 결과 */
export interface ScreenDetailView extends ScreenView {
  /** 화면을 열었을 때 넘어간 주소. 넘어가지 않았으면 null */
  redirectTo: string | null;
  /** 같은 화면에서 막힌 주소. 다른 값으로는 열릴 수 있음 */
  blockedUrls: string[];
}

export interface ScreenDetail {
  screenId: number;
  routeTemplate: string;
  name: string | null;
  views: ScreenDetailView[];
  endpoints: ScreenEndpoint[];
}

export interface EndpointAccess {
  roleId: number;
  result: AccessResult;
  unknownReason: UnknownReason | null;
  suspicion: 'NONE' | 'SUSPECT' | 'CHECK' | 'NOTE';
}

export interface Endpoint {
  endpointId: number;
  method: string;
  host: string;
  pathTemplate: string;
  folderPath: string;
  sortKey: string;
  isCommon: boolean;
  recordState: RecordState;
  sources: CollectSource[];
  paramNames: string[];
  screenIds: number[];
  access: EndpointAccess[];
}

export type ParamLocation = 'PATH' | 'QUERY' | 'HEADER' | 'COOKIE' | 'BODY';
export type BodyType = 'NONE' | 'JSON' | 'FORM' | 'MULTIPART' | 'TEXT' | 'BINARY';
export type BlockReason = 'DANGEROUS' | 'SAFE_MODE' | 'EXCLUDED';

export interface EndpointParam {
  location: ParamLocation;
  name: string;
  valueType: string | null;
  /** 모르면 null */
  isRequired: boolean | null;
  exampleValue: string | null;
}

/** 구조 파악 때 보낸 요청과 받은 응답 하나. 막은 요청은 blockReason만 있고 응답 값은 null */
export interface Exchange {
  exchangeId: number;
  kind: 'CRAWLED' | 'PROBE' | 'CROSS_REPLAY';
  accountAlias: string | null;
  url: string;
  pageUrl: string | null;
  reqHeaders: Record<string, string>;
  reqBodyType: BodyType;
  reqBody: string | null;
  statusCode: number | null;
  timeMs: number | null;
  resHeaders: Record<string, string> | null;
  resContentType: string | null;
  /** 잘리기 전의 원래 크기 */
  resSizeBytes: number | null;
  /** 파일 응답이면 null */
  resBody: string | null;
  resTruncated: boolean;
  blockReason: BlockReason | null;
  recordedAt: string;
}

export interface EndpointDetail {
  endpointId: number;
  method: string;
  host: string;
  pathTemplate: string;
  params: EndpointParam[];
  access: EndpointAccess;
  /** 고른 역할로 보낸 요청. 화면에는 첫 번째를 먼저 표시 */
  exchanges: Exchange[];
}

/** 데이터의 주인마다 하나 (VIEW-009). 본인이 맨 앞이고, 남의 데이터만 불렀으면 본인이 없음 */
export interface Comparison {
  ownerAccountId: number;
  ownerAlias: string;
  isMine: boolean;
  /** 데이터를 만든 순간을 못 봐 주인을 추정한 것 */
  isEstimated: boolean;
  exchange: Exchange;
}

export interface EndpointComparisons {
  callerAlias: string | null;
  comparisons: Comparison[];
  /** 비교할 것이 없는 이유. 테스트 계정이 하나뿐이거나, 다른 주인의 데이터를 부른 기록이 없음 */
  emptyReason: 'NO_OTHER_ACCOUNT' | 'NO_RECORD' | null;
}

export interface DiffEndpoint {
  method: string;
  host: string;
  pathTemplate: string;
}

/** 바로 앞에 성공한 실행과 달라진 것 (VIEW-013) */
export interface RunDiff {
  /** 비교할 앞 실행이 없으면 null */
  baseRunId: number | null;
  /** 대상 URL이 바뀌었으면 비교하지 않아 목록이 모두 빔 */
  isTargetChanged: boolean;
  isModeChanged: boolean;
  addedScreens: string[];
  removedScreens: string[];
  addedEndpoints: DiffEndpoint[];
  removedEndpoints: DiffEndpoint[];
}

// 끝난 실행의 결과는 바뀌지 않으므로 한 번 받은 값을 계속 사용
const FIXED = { staleTime: Infinity };

/** 역할 버튼과 상단 요약 (4.2.1) */
export const useSummary = (runId: number) =>
  useQuery({
    queryKey: ['crawl-runs', runId, 'summary'],
    queryFn: () => api.get<RunSummary>(`/crawl-runs/${runId}/summary`),
    ...FIXED,
  });

/** 이름 붙이기(4.1.5)로 바뀔 수 있어 다시 받을 수 있게 둠 */
export const useScreens = (runId: number) =>
  useQuery({
    queryKey: ['crawl-runs', runId, 'screens'],
    queryFn: () => api.get<{ screens: ScreenSummary[] }>(`/crawl-runs/${runId}/screens`).then((d) => d.screens),
  });

/** 화면 이동 선 (4.1.3). 메뉴 이동도 함께 오고, 선에서 빼는 것은 toLines가 맡음 */
export const useScreenEdges = (runId: number) =>
  useQuery({
    queryKey: ['crawl-runs', runId, 'screen-edges'],
    queryFn: () => api.get<{ edges: ScreenEdge[] }>(`/crawl-runs/${runId}/screen-edges`).then((d) => d.edges),
    ...FIXED,
  });

/** 이전 실행과 달라진 것 (4.5.2) */
export const useRunDiff = (runId: number) =>
  useQuery({
    queryKey: ['crawl-runs', runId, 'diff'],
    queryFn: () => api.get<RunDiff>(`/crawl-runs/${runId}/diff`),
    ...FIXED,
  });

/** 화면 이름 붙이기 (4.1.5). 빈 이름을 보내면 지워짐 */
export function useSaveLabel(projectId: string, runId: number) {
  const queryClient = useQueryClient();
  const queryKey = ['crawl-runs', runId, 'screens'];
  return useMutation({
    mutationFn: (body: { routeTemplate: string; name: string }) =>
      api.put<{ routeTemplate: string; name: string | null }>(`/projects/${projectId}/screen-labels`, body),
    onSuccess: async (saved) => {
      // 저장하기 전에 보낸 조회가 늦게 와서 옛 이름으로 되돌리지 않게 함
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<ScreenSummary[]>(queryKey, (screens) =>
        screens?.map((s) => (s.routeTemplate === saved.routeTemplate ? { ...s, name: saved.name } : s)),
      );
    },
  });
}

/** 화면 하나가 부르는 API (4.3.1). 메서드, 주소, 권한은 useEndpoints에서 번호로 찾음 */
export const useScreenDetail = (screenId: number) =>
  useQuery({
    queryKey: ['screens', screenId],
    queryFn: () => api.get<ScreenDetail>(`/screens/${screenId}`),
    ...FIXED,
  });

/** 화면 사진 (4.1.4, 4.3.2). 역할마다 따로 기억해 다시 고를 때 또 받지 않음. thumb은 지도용, full은 크게 보기용 */
export const useCapture = (screenId: number, roleId: number, enabled: boolean, size: 'thumb' | 'full' = 'thumb') =>
  useQuery({
    // 토큰이 있어야 받을 수 있어 img의 주소로 바로 쓰지 않고 파일로 받음
    queryKey: ['captures', screenId, roleId, size],
    queryFn: async () => (await send('GET', `/screens/${screenId}/captures/${roleId}?size=${size}`)).blob(),
    enabled,
    // 원래 크기는 커서 쓰지 않으면 5분 뒤 지워지는 기본값을 따름
    gcTime: size === 'thumb' ? Infinity : undefined,
    ...FIXED,
  });

export const useEndpoints = (runId: number) =>
  useQuery({
    queryKey: ['crawl-runs', runId, 'endpoints'],
    queryFn: () => api.get<{ endpoints: Endpoint[] }>(`/crawl-runs/${runId}/endpoints`).then((d) => d.endpoints),
    ...FIXED,
  });

/** 화면마다 API를 부르는 계기 조회용. 받은 화면만 data에 담고, 실패한 화면이 있으면 isError로 알림 */
export function useScreenDetails(screenIds: number[]) {
  const queryClient = useQueryClient();
  const result = useQueries({
    queries: screenIds.map((id) => ({
      queryKey: ['screens', id],
      queryFn: () => api.get<ScreenDetail>(`/screens/${id}`),
      ...FIXED,
    })),
    combine: (results) => ({ data: results.flatMap((r) => r.data ?? []), isError: results.some((r) => r.isError) }),
  });
  const retry = () => queryClient.refetchQueries({ queryKey: ['screens'], predicate: (q) => q.state.status === 'error' });
  return { ...result, retry };
}

/** 본인과 다른 계정의 데이터로 부른 결과 (4.4.5). 구조 파악 때 받은 응답만 오고 대상 웹에 새로 보내지 않음 */
export const useEndpointComparisons = (endpointId: number, roleId: number) =>
  useQuery({
    queryKey: ['endpoints', endpointId, roleId, 'comparisons'],
    queryFn: () => api.get<EndpointComparisons>(`/endpoints/${endpointId}/comparisons?roleId=${roleId}`),
    ...FIXED,
  });

/** 펼친 줄의 요청과 응답 (4.4.2). 역할마다 따로 저장해 앞 역할의 응답이 남지 않게 함 */
export const useEndpointDetail = (endpointId: number, roleId: number) =>
  useQuery({
    queryKey: ['endpoints', endpointId, roleId],
    queryFn: () => api.get<EndpointDetail>(`/endpoints/${endpointId}?roleId=${roleId}`),
    ...FIXED,
  });

/** 내보내기 주소의 끝과, 서버가 이름을 주지 않았을 때 쓸 파일 이름 */
const EXPORT_FILES = { endpoints: 'API목록.xlsx', postman: 'Postman.json' };

/** 파일 받아 저장하기 (VIEW-011, VIEW-012). 토큰이 있어야 받을 수 있어 링크로 바로 열지 않음 */
export const useExport = (runId: number, kind: keyof typeof EXPORT_FILES) =>
  useMutation({
    mutationFn: async () => {
      const res = await send('GET', `/crawl-runs/${runId}/exports/${kind}`);
      saveFile(await res.blob(), fileNameOf(res.headers.get('Content-Disposition'), EXPORT_FILES[kind]));
    },
  });
