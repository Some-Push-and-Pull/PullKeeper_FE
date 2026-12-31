import { expect, test } from 'vitest';
import { ApiError } from '../../api/client';
import { changesOf, diffText, isMissing, progressText } from './rerunText';
import type { RunDiff } from './viewApi';

const diff = (rest: Partial<RunDiff> = {}): RunDiff => ({
  baseRunId: 11,
  isTargetChanged: false,
  isModeChanged: false,
  addedScreens: [],
  removedScreens: [],
  addedEndpoints: [],
  removedEndpoints: [],
  ...rest,
});
const zip = { method: 'GET', host: 'pushme.lab', pathTemplate: '/api/documents/{id}/zip' };
const old = { method: 'GET', host: 'pushme.lab', pathTemplate: '/api/documents/export' };

test('새로 찾은 API와 없어진 API의 수를 표시', () => {
  expect(diffText(diff({ addedEndpoints: [zip], removedEndpoints: [old] }))).toBe('새로 찾은 API 1개, 없어진 API 1개');
});

test('바뀐 종류만 표시하고 화면이 바뀐 것도 알림', () => {
  expect(diffText(diff({ removedEndpoints: [zip, old] }))).toBe('없어진 API 2개');
  expect(diffText(diff({ addedScreens: ['/polls'], removedScreens: ['/a', '/b'] }))).toBe('새로 찾은 화면 1개, 없어진 화면 2개');
  expect(changesOf(diff({ addedEndpoints: [zip] })).map((c) => c.items)).toEqual([['GET /api/documents/{id}/zip']]);
});

test('달라진 것이 없으면 없다고 표시', () => {
  expect(diffText(diff())).toBe('달라진 화면과 API가 없습니다.');
  expect(diffText(diff({ isModeChanged: true }))).toBe('달라진 화면과 API가 없습니다.');
});

test('실행 모드가 다르면 차이가 클 수 있다고 함께 표시', () => {
  expect(diffText(diff({ isModeChanged: true, addedEndpoints: [zip] }))).toBe('새로 찾은 API 1개. 실행 모드가 달라 차이가 클 수 있습니다.');
});

test('대상 URL이 바뀌었으면 수를 세지 않음', () => {
  expect(diffText(diff({ isTargetChanged: true }))).toBe('대상 URL이 바뀌어 비교하지 않았습니다.');
});

test('비교할 앞 실행이 없으면 안내하지 않음', () => {
  expect(diffText(diff({ baseRunId: null }))).toBeNull();
});

test('도는 동안 이전 결과를 보여 준다고 알리고, 대기 중이면 순서도 표시', () => {
  expect(progressText({ status: 'RUNNING' })).toBe('다시 탐색하고 있습니다. 끝날 때까지 이전 결과를 보여 줍니다.');
  expect(progressText({ status: 'QUEUED', queuePosition: 2 })).toContain('앞에 2개 실행이 있습니다.');
});

test('비교 API가 없는 서버의 404만 오류로 보이지 않음', () => {
  expect(isMissing(new ApiError(404, 'NOT_FOUND', ''))).toBe(true);
  expect(isMissing(new ApiError(500, 'INTERNAL_ERROR', ''))).toBe(false);
  expect(isMissing(new TypeError('fetch'))).toBe(false);
});
