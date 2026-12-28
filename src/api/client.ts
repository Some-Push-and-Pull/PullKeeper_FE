/** 서버를 부르는 코드. 화면에서는 fetch를 직접 쓰지 않고 api.get, api.post 등을 쓴다. */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** 400에서 잘못된 칸의 이름. 예: name, roles[0].displayName */
    readonly field?: string,
  ) {
    super(message);
  }
}

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null);
  const code: string = body?.error?.code ?? 'UNKNOWN';
  const message: string = body?.error?.message ?? '잠시 후 다시 시도하세요.';
  const match = code === 'VALIDATION_ERROR' ? /^([\w.[\]]+): (.+)$/.exec(message) : null;
  return new ApiError(res.status, code, match ? match[2] : message, match?.[1]);
}

export interface Session {
  accessToken: string;
  displayName: string;
}

// 액세스 토큰은 메모리에만 둠. 새로 고침하면 쿠키(pk_refresh)로 다시 받음 (1.1.3)
let accessToken: string | null = null;
let refreshing: Promise<Session> | null = null;
let onSessionLost = () => {};

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

/** 토큰을 다시 받아도 401일 때 부를 함수 등록 */
export const setSessionLostHandler = (handler: () => void) => {
  onSessionLost = handler;
};

/** 여러 탭이 같은 쿠키를 함께 쓰므로 토큰을 바꾸는 요청은 탭끼리도 차례로 처리함 */
const inOrder = <T>(run: () => Promise<T>): Promise<T> =>
  navigator.locks ? (navigator.locks.request('pk-refresh', run) as Promise<T>) : run();

/** 토큰 다시 받기(AUTH-003). 이미 쓴 토큰을 또 보내면 모든 로그인이 끊기므로 동시에 불러도 요청은 한 번만 보냄 */
export function refreshSession(): Promise<Session> {
  refreshing ??= inOrder(() => json<Session>('POST', '/auth/refresh'))
    .then((session) => {
      accessToken = session.accessToken;
      return session;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** 로그아웃(AUTH-004). 성공해야 쿠키가 지워지므로 토큰은 그 뒤에 비움 */
export async function endSession(): Promise<void> {
  await inOrder(() => send('POST', '/auth/logout'));
  accessToken = null;
}

function call(method: string, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

/** 401 처리. 기다리는 동안 다른 요청이 이미 새 토큰을 받았으면 그 토큰을 그대로 씀 */
async function renew(usedToken: string | null): Promise<boolean> {
  if (accessToken !== usedToken) return accessToken !== null;
  try {
    await refreshSession();
    return true;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return false;
    throw e;
  }
}

/** 응답을 그대로 돌려준다. 사진이나 엑셀처럼 JSON이 아닌 것을 받을 때 쓴다. 예: (await send('GET', url)).blob() */
export async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const usedToken = accessToken;
  let res = await call(method, path, body);
  // 로그인 주소(/auth/)의 401은 비밀번호 틀림 같은 답이라 토큰을 다시 받지 않음
  if (res.status === 401 && !path.startsWith('/auth/')) {
    if (await renew(usedToken)) res = await call(method, path, body);
    if (res.status === 401) {
      accessToken = null;
      onSessionLost();
    }
  }
  if (!res.ok) throw await toError(res);
  return res;
}

async function json<T>(method: string, path: string, body?: unknown): Promise<T> {
  return (await (await send(method, path, body)).json()).data;
}

export const api = {
  get: <T>(path: string) => json<T>('GET', path),
  post: <T>(path: string, body?: unknown) => json<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => json<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => json<T>('PATCH', path, body),
  delete: <T>(path: string) => json<T>('DELETE', path),
};
