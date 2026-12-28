import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ApiError, api, endSession, refreshSession, startSession } from '../../api/client';

/** 로그인 상태. 값이 있으면 로그인, null이면 로그아웃. 화면에서는 useSession만 씀 */

const KEY = ['session'];

// TODO: 백엔드에 토큰 다시 받기와 로그아웃 API(T14)가 들어오면 이 함수와 부르는 곳 두 군데를 지움.
// 그 전까지 서버는 DEV_USER로 모두 통과시키고 /auth 주소는 404로 답함
const noAuthApiYet = (e: unknown) => import.meta.env.DEV && e instanceof ApiError && e.status === 404;

async function restoreSession(): Promise<{ displayName: string } | null> {
  try {
    const { displayName } = await refreshSession();
    return { displayName };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    if (noAuthApiYet(e)) return { displayName: '개발용 회원' };
    throw e;
  }
}

/** 처음 열 때 한 번만 토큰을 다시 받음. 이후 갱신은 api/client.ts가 맡음 */
export const useSession = () =>
  useQuery({ queryKey: KEY, queryFn: restoreSession, staleTime: Infinity, gcTime: Infinity, retry: false });

/** 로그인 상태를 비우고, 다음 사람이 볼 수 없게 받아 둔 데이터도 지움 */
export function clearSession(queryClient: QueryClient) {
  queryClient.setQueryData(KEY, null);
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== KEY[0] });
}

/** 로그인(AUTH-002). 다른 회원의 데이터가 남아 있지 않게 비운 뒤 로그인 상태로 바꿈 */
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startSession,
    onSuccess: ({ displayName }) => {
      clearSession(queryClient);
      queryClient.setQueryData(KEY, { displayName });
    },
  });
}

/** 회원가입(AUTH-001). 이미 가입된 이메일이어도 성공으로 답함 */
export const useSignup = () =>
  useMutation({
    mutationFn: (body: { loginId: string; email: string; password: string }) => api.post<null>('/auth/signup', body),
  });

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      endSession().catch((e) => {
        if (!noAuthApiYet(e)) throw e;
      }),
    onSuccess: () => clearSession(queryClient),
  });
}
