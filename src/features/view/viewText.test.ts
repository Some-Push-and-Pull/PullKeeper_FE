import { expect, test } from 'vitest';
import type { Endpoint, EndpointAccess, RoleSummary, RunSummary, ScreenEndpoint } from './viewApi';
import { accessOf, callableText, callerText, callState, deniedText, isDenied, summaryText, unknownText } from './viewText';

const access = (result: string, unknownReason: string | null = null) =>
  ({ roleId: 3, result, unknownReason, suspicion: 'NONE' }) as EndpointAccess;
const endpoint = (...list: EndpointAccess[]) => ({ access: list }) as Endpoint;

test('막힌 API는 401과 403으로 구분', () => {
  expect(callState(access('UNAUTHORIZED'))).toBe('denied');
  expect(callState(access('FORBIDDEN'))).toBe('denied');
  expect(deniedText(access('UNAUTHORIZED'))).toBe('401, 로그인 필요');
  expect(deniedText(access('FORBIDDEN'))).toBe('403, 권한 부족');
  expect(deniedText(access('ALLOWED'))).toBeNull();
});

test('모르는 API는 확인 필요와 이유', () => {
  expect(unknownText(access('UNKNOWN', 'BAD_VALUE'))).toBe('확인 필요: 요청 값 문제');
  expect(unknownText(access('UNKNOWN'))).toBe('확인 필요');
});

test('고른 역할의 판정이 없으면 쓸 수 있는 것으로 세지 않음', () => {
  const list = [endpoint(access('ALLOWED')), endpoint(access('FORBIDDEN')), endpoint()];
  expect(callState(accessOf(list[2], 3))).toBe('check');
  expect(callableText(list, 3)).toBe('호출 가능 1 / 3');
});

test('접근 불가 숨기기는 막힌 API만 빼고 확인 필요는 남김', () => {
  const list = [endpoint(access('ALLOWED')), endpoint(access('UNAUTHORIZED')), endpoint(access('FORBIDDEN')), endpoint(access('UNKNOWN', 'BAD_VALUE')), endpoint()];
  expect(list.map((e) => isDenied(e, 3))).toEqual([false, true, true, false, false]);
});

test('로그인에 실패한 역할은 호출 가능 수를 0으로 세지 않음', () => {
  expect(callableText([endpoint(access('UNKNOWN', 'LOGIN_FAILED'))], 3)).toBe('호출 가능 수 확인 필요');
});

const role = (values: Partial<RoleSummary>): RoleSummary => ({
  roleId: 7, displayName: '사원', enteredScreens: 14, allowedEndpoints: 34, loginFailed: false, ...values,
});
const text = (picked: RoleSummary, ...others: RoleSummary[]) =>
  summaryText({ defaultRoleId: 5, screenTotal: 17, endpointTotal: 39, sources: ['BROWSER', 'PROBE'], roles: [picked, ...others] } satisfies RunSummary, picked);

test('고른 역할의 수와 전체 수를 함께 표시', () => {
  expect(text(role({}))).toBe('화면 14 / 17, API 34 / 39, 출처 화면, 탐침');
});

test('이름을 붙인 화면이 있을 때만 그 수를 표시', () => {
  const summary: RunSummary = { defaultRoleId: 7, screenTotal: 17, endpointTotal: 39, sources: ['BROWSER'], roles: [role({})] };
  expect(summaryText(summary, role({}), 2)).toBe('화면 14 / 17, API 34 / 39, 출처 화면, 이름 지정 2개');
  expect(summaryText(summary, role({}), 0)).not.toContain('이름 지정');
});

test('모든 역할의 화면 수가 0이면 아직 모르는 값이라 전체 수만 표시', () => {
  expect(text(role({ enteredScreens: 0 }))).toContain('화면 17,');
  expect(text(role({ enteredScreens: 0 }), role({ enteredScreens: 3 }))).toContain('화면 0 / 17,');
});

test('로그인에 실패한 역할은 숫자 대신 확인 필요', () => {
  expect(text(role({ loginFailed: true, allowedEndpoints: null, enteredScreens: 0 }))).toBe('화면 확인 필요, API 확인 필요, 출처 화면, 탐침');
});

test('부르는 곳은 언제 부르는지만 쉼표로 이음', () => {
  const at = (...triggers: ScreenEndpoint['triggers']) => callerText({ endpointId: 1, isCommon: false, triggers });
  expect(at('CLICK')).toBe('버튼을 눌렀을 때');
  expect(at('ENTRY', 'SUBMIT', 'LOGIN')).toBe('화면이 열릴 때, 입력한 값을 보낼 때, 로그인할 때');
});
