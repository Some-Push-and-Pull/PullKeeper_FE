import { expect, test } from 'vitest';
import type { Endpoint, EndpointAccess } from './viewApi';
import { accessOf, callableText, callState, deniedText, unknownText } from './viewText';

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

test('로그인에 실패한 역할은 호출 가능 수를 0으로 세지 않음', () => {
  expect(callableText([endpoint(access('UNKNOWN', 'LOGIN_FAILED'))], 3)).toBe('호출 가능 수 확인 필요');
});
