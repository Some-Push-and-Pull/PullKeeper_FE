import { expect, test } from 'vitest';
import { duration, PHASES, queueText, runTime, toMinute } from './runText';

test('걸린 시간을 분과 초로 표시', () => {
  expect(duration('2026-12-28T10:00:00', '2026-12-28T10:20:55')).toBe('20분 55초');
  expect(duration('2026-12-28T10:00:00', '2026-12-28T10:00:42')).toBe('42초');
  expect(duration('2026-12-28T23:50:00', '2026-12-29T01:20:03')).toBe('90분 3초');
});

test('서버가 소수점 아래 초를 보내도 표시', () => {
  expect(duration('2026-12-28T10:00:00.123456', '2026-12-28T10:03:02.2')).toBe('3분 2초');
  expect(toMinute('2026-12-28T10:00:00.123456')).toBe('2026-12-28 10:00');
});

const run = { createdAt: '2026-12-28T09:52:10', startedAt: '2026-12-28T10:00:00', finishedAt: null };

test('실행 상태에 맞는 시각을 표시', () => {
  expect(runTime({ ...run, startedAt: null })).toBe('시작 누름 09:52');
  expect(runTime(run)).toBe('시작 10:00');
  expect(runTime(run, 312)).toBe('시작 10:00, 지난 시간 5분 12초');
  expect(runTime({ ...run, finishedAt: '2026-12-28T10:20:55' })).toBe('2026-12-28 10:00부터 10:20까지, 20분 55초');
});

test('날을 넘긴 실행은 끝난 날짜도 표시', () => {
  expect(runTime({ ...run, startedAt: '2026-12-28T23:50:00', finishedAt: '2026-12-29T01:20:03' })).toBe('2026-12-28 23:50부터 2026-12-29 01:20까지, 90분 3초');
});

test('대기 중이면 앞에 있는 실행 수를 표시', () => {
  expect(queueText(2)).toBe('앞에 2개 실행이 있습니다. 앞 실행이 끝나면 자동으로 시작합니다.');
  expect(queueText(0)).toBe('다음 차례입니다. 앞 실행이 끝나면 자동으로 시작합니다.');
});

test('순서를 받기 전에는 앞에 있는 실행 수를 적지 않음', () => {
  expect(queueText()).toBe('차례가 되면 자동으로 시작합니다.');
  expect(queueText(null)).toBe('차례가 되면 자동으로 시작합니다.');
});

test('단계 이름은 서버가 보내는 8개와 순서가 같음', () => {
  expect(PHASES.map((p) => p.phase)).toEqual(['fingerprint', 'discover', 'crawl', 'disposable', 'normalize', 'replay', 'destructive', 'report']);
});
