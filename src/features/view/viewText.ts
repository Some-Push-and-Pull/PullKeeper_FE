import type { CollectSource, ScreenEndpoint, ScreenSummary } from './viewApi';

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

export type EnterState = 'open' | 'denied' | 'check';

/** 고른 역할로 이 화면에 들어갈 수 있는지 (4.2.2). 지도와 상세가 함께 씀 */
export function enterState(screen: ScreenSummary, roleId: number): EnterState {
  const view = screen.views.find((v) => v.roleId === roleId);
  if (view?.access === 'DENIED' || view?.access === 'LOGIN_REDIRECT') return 'denied';
  return view?.access === 'ENTERED' && !view.allRequestsFailed ? 'open' : 'check';
}
