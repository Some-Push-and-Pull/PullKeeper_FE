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

/** 응답을 그대로 돌려준다. 사진이나 엑셀처럼 JSON이 아닌 것을 받을 때 쓴다. 예: (await send('GET', url)).blob() */
export async function send(method: string, path: string, body?: unknown): Promise<Response> {
  // 로그인을 만들면 여기에서 토큰을 붙이고, 401이면 토큰을 다시 받는다 (1.1.3)
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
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
