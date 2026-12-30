import { expect, test } from 'vitest';
import { startLink, stepsOf } from './dashboardText';

const states = (...args: Parameters<typeof stepsOf>) => stepsOf(...args).slice(0, 2).map((s) => s.state);

test('가장 최근 실행으로 구조 파악의 상태를 정함', () => {
  expect(states(undefined, false)).toEqual(['시작 전', '시작 전']);
  expect(states('QUEUED', false)).toEqual(['진행 중', '시작 전']);
  expect(states('RUNNING', false)).toEqual(['진행 중', '시작 전']);
  expect(states('DONE', true)).toEqual(['완료', '볼 수 있음']);
  expect(states('FAILED', false)).toEqual(['실패', '시작 전']);
  expect(states('CANCELED', false)).toEqual(['시작 전', '시작 전']);
});

test('성공한 실행이 있으면 다시 돌리거나 실패해도 API 시각화를 볼 수 있음', () => {
  expect(states('RUNNING', true)).toEqual(['진행 중', '볼 수 있음']);
  expect(states('FAILED', true)).toEqual(['완료', '볼 수 있음']);
});

test('아직 만들지 않은 과정은 준비 중', () => {
  expect(stepsOf('DONE', true).slice(2).map((s) => s.state)).toEqual(['준비 중', '준비 중', '준비 중', '준비 중']);
});

test('실행한 적이 있는지와 성공한 실행이 있는지로 버튼을 정함', () => {
  expect(startLink({ projectId: 1, currentCrawlRunId: null }, false)).toEqual({ label: '진단 시작하기', to: '/projects/1/crawl' });
  expect(startLink({ projectId: 1, currentCrawlRunId: null }, true)).toEqual({ label: '진단 이어서 하기', to: '/projects/1/crawl' });
  expect(startLink({ projectId: 1, currentCrawlRunId: 12 }, true)).toEqual({ label: '진단 이어서 하기', to: '/projects/1/map' });
});
