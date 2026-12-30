import type {
  BlockReason, CollectSource, Endpoint, EndpointAccess, ParamLocation, RoleSummary, RunSummary, ScreenDetail, ScreenEndpoint, ScreenSummary, UnknownReason,
} from './viewApi';

/** 서버가 준 값을 화면의 글자로 바꾸는 곳. 판정은 하지 않음 (4.4) */

const SOURCE_LABEL: Record<CollectSource, string> = {
  BROWSER: '화면',
  PROBE: '탐침',
  API_DOC: '공개 문서',
  MANUAL: '수동 기록',
  KATANA: 'katana',
};

const ELEMENT_LABEL: Record<string, string> = {
  BUTTON: '버튼',
  LINK: '링크',
  TAB: '탭',
  MENU: '메뉴',
  INPUT: '입력칸',
  SELECT: '선택칸',
};

/** 수집 출처 (4.4.6) */
export const sourceText = (sources: CollectSource[]) =>
  sources.length ? sources.map((s) => SOURCE_LABEL[s] ?? s).join(', ') : '출처 없음';

export type CaptureState = 'ready' | 'missed' | 'check';

/** 고른 역할의 사진이 있는지 (4.1.4). missed는 그 역할의 사진만 없음, check는 어느 역할로도 찍지 못함 */
export function captureState({ views }: ScreenSummary, roleId: number): CaptureState {
  if (views.find((v) => v.roleId === roleId)?.hasCapture) return 'ready';
  return views.some((v) => v.hasCapture) ? 'missed' : 'check';
}

/** 표의 "부르는 곳". 요소 이름을 모르면 "버튼을 눌렀을 때" */
export function callerText({ triggers, elementTexts, elementKinds }: ScreenEndpoint): string {
  return triggers
    .flatMap((trigger) => {
      if (trigger === 'ENTRY') return '화면이 열릴 때';
      if (trigger === 'SUBMIT') return '입력한 값을 보낼 때';
      if (trigger === 'LOGIN') return '로그인할 때';
      if (!elementTexts.length) return '버튼을 눌렀을 때';
      return elementTexts.map((text, i) => [text, ELEMENT_LABEL[elementKinds[i] ?? '']].filter(Boolean).join(' '));
    })
    .join(', ');
}

/** 표의 "보내는 값". 세 개가 넘으면 줄임 */
export function paramText(names: string[]): string {
  if (!names.length) return '없음';
  return names.length > 3 ? `${names.slice(0, 3).join(', ')} 외 ${names.length - 3}개` : names.join(', ');
}

/** 카드의 API 수. 고른 역할이 호출할 수 있는 수 / 전체 (4.1.1) */
export function apiCountText({ views, endpointTotal }: ScreenSummary, roleId: number): string {
  return `API ${views.find((v) => v.roleId === roleId)?.allowedEndpoints ?? 0} / ${endpointTotal}`;
}

/** 역할 버튼의 숫자. 로그인에 실패하면 권한이 없는 역할처럼 보이지 않게 "확인 필요"로 표시 (4.2.1) */
export const roleCountText = ({ loginFailed, allowedEndpoints }: RoleSummary): string =>
  loginFailed || allowedEndpoints === null ? '확인 필요' : String(allowedEndpoints);

/** 상단 요약. 예: 화면 14 / 17, API 34 / 39, 출처 화면, 탐침, 이름 지정 2개 (4.2.1, 4.1.5) */
export function summaryText({ screenTotal, endpointTotal, sources, roles }: RunSummary, role: RoleSummary, named = 0): string {
  // 화면 진입 결과가 저장되기 전(T12)에는 모든 역할이 0이라 전체 수만 표시
  const isKnown = roles.some((r) => r.enteredScreens > 0);
  const screens = role.loginFailed ? '확인 필요' : isKnown ? `${role.enteredScreens} / ${screenTotal}` : screenTotal;
  const count = roleCountText(role);
  const apis = count === '확인 필요' ? count : `${count} / ${endpointTotal}`;
  return `화면 ${screens}, API ${apis}, 출처 ${sourceText(sources)}${named ? `, 이름 지정 ${named}개` : ''}`;
}

/** 상세에 보여 줄 접근 불가나 확인 필요의 이유 (4.3.1). 들어갈 수 있거나 이유를 모르면 null */
export function screenNotice({ views }: ScreenSummary, roleId: number): string | null {
  const view = views.find((v) => v.roleId === roleId);
  const denied = {
    LOGIN_REDIRECT: '로그인 화면으로 이동합니다.',
    DENIED: view?.isEstimated ? '이 역할에서만 404 화면이 나와 접근 불가로 추정했습니다.' : '접근 권한이 없다는 안내 화면이 나옵니다.',
  };
  if (view?.access === 'LOGIN_REDIRECT' || view?.access === 'DENIED') return `${denied[view.access]} 아래 API는 같은 역할로 직접 불러 본 결과입니다.`;
  if (view?.allRequestsFailed) return '이 화면에서 부른 요청이 모두 실패했습니다. 실제로 없는 화면일 수 있습니다.';
  return view?.access === 'UNKNOWN' ? view.unknownReason : null;
}

/** 상세에 보여 줄 넘어간 주소와 막힌 주소 (4.2.2). 화면의 주소와 같은 것은 이미 제목에 있어 뺌 */
export function entryUrls({ routeTemplate, views }: ScreenDetail, roleId: number) {
  const view = views.find((v) => v.roleId === roleId);
  return {
    redirectTo: view?.redirectTo ?? null,
    blocked: view?.blockedUrls.filter((url) => url !== routeTemplate) ?? [],
  };
}

export type EnterState = 'open' | 'denied' | 'check';

/** 고른 역할로 이 화면에 들어갈 수 있는지 (4.2.2). 지도와 상세가 함께 씀 */
export function enterState(screen: ScreenSummary, roleId: number): EnterState {
  const view = screen.views.find((v) => v.roleId === roleId);
  if (view?.access === 'DENIED' || view?.access === 'LOGIN_REDIRECT') return 'denied';
  return view?.access === 'ENTERED' && !view.allRequestsFailed ? 'open' : 'check';
}

const UNKNOWN_LABEL: Record<UnknownReason, string> = {
  NOT_SENT: '보내지 않음',
  BAD_VALUE: '요청 값 문제',
  NOT_FOUND: '대상 없음',
  SERVER_ERROR: '서버 오류',
  LOGIN_FAILED: '로그인 실패',
};

/** 고른 역할의 판정. 판정이 없으면 undefined */
export const accessOf = (endpoint: Endpoint, roleId: number) => endpoint.access.find((a) => a.roleId === roleId);

/** API의 표시 (4.2.3). 판정이 없거나 모르는 값이면 쓸 수 있는 것처럼 보이지 않게 "확인 필요"로 처리 */
export function callState(access?: EndpointAccess): EnterState {
  if (access?.result === 'UNAUTHORIZED' || access?.result === 'FORBIDDEN') return 'denied';
  return access?.result === 'ALLOWED' ? 'open' : 'check';
}

/** "확인 필요"와 이유 */
export function unknownText(access?: EndpointAccess): string {
  const reason = access?.unknownReason;
  return reason ? `확인 필요: ${UNKNOWN_LABEL[reason] ?? reason}` : '확인 필요';
}

/** 막힌 이유. 거부 문구를 200으로 주는 웹도 있어 응답 코드가 아닌 서버의 판정을 사용 */
export function deniedText(access?: EndpointAccess): string | null {
  if (access?.result === 'UNAUTHORIZED') return '401, 로그인 필요';
  return access?.result === 'FORBIDDEN' ? '403, 권한 부족' : null;
}

/** 고른 역할이 호출할 수 있는 API 수 / 전체. 로그인에 실패한 역할은 모두 막힌 것처럼 보이지 않게 숫자 대신 "확인 필요" (4.2.1) */
export function callableText(endpoints: Endpoint[], roleId: number): string {
  const list = endpoints.map((e) => accessOf(e, roleId));
  if (list.some((a) => a?.unknownReason === 'LOGIN_FAILED')) return '호출 가능 수 확인 필요';
  return `호출 가능 ${list.filter((a) => callState(a) === 'open').length} / ${list.length}`;
}

/** 요청을 보내지 않고 막은 이유 (4.4.4) */
export const BLOCK_LABEL: Record<BlockReason, string> = {
  DANGEROUS: '위험한 요청',
  SAFE_MODE: '안전 모드',
  EXCLUDED: '진단 제외 범위',
};

/** 파라미터의 위치 (4.4.3) */
export const LOCATION_LABEL: Record<ParamLocation, string> = {
  PATH: '경로',
  QUERY: '쿼리',
  HEADER: '헤더',
  COOKIE: '쿠키',
  BODY: '본문',
};

const TYPE_LABEL: Record<string, string> = { number: '숫자', integer: '숫자', string: '글자', boolean: '참/거짓' };

/** 파라미터의 형식. 모르면 빈칸 */
export const typeText = (type: string | null) => (type ? (TYPE_LABEL[type.toLowerCase()] ?? type) : '');

export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
