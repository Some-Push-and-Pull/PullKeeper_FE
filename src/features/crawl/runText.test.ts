import { expect, test } from 'vitest';
import { duration, toMinute } from './runText';

test('걸린 시간을 분과 초로 표시', () => {
  expect(duration('2026-12-28T10:00:00', '2026-12-28T10:20:55')).toBe('20분 55초');
  expect(duration('2026-12-28T10:00:00', '2026-12-28T10:00:42')).toBe('42초');
  expect(duration('2026-12-28T23:50:00', '2026-12-29T01:20:03')).toBe('90분 3초');
});

test('서버가 소수점 아래 초를 보내도 표시', () => {
  expect(duration('2026-12-28T10:00:00.123456', '2026-12-28T10:03:02.2')).toBe('3분 2초');
  expect(toMinute('2026-12-28T10:00:00.123456')).toBe('2026-12-28 10:00');
});
