import { expect, test } from 'vitest';
import { changeZoom, fitZoom } from './mapScale';

test('버튼과 휠은 25%와 200% 사이에서 멈춤', () => {
  expect(changeZoom(0.3, 0.2)).toBe(0.25);
  expect(changeZoom(1.95, 2.05)).toBe(2);
  expect(changeZoom(1, 1.1)).toBe(1.1);
});

test('한눈에 보기로 25%보다 작아진 뒤 축소하면 그대로, 확대하면 커짐', () => {
  expect(changeZoom(0.13, 0.03)).toBe(0.13);
  expect(changeZoom(0.13, 0.23)).toBe(0.23);
});

test('화면이 많으면 25%보다 작아져도 모두 들어감', () => {
  const map = { width: 886, height: 4918 };
  const box = { width: 900, height: 640 };
  const zoom = fitZoom(map, box);
  expect(zoom).toBe(0.13);
  expect(map.height * zoom).toBeLessThanOrEqual(box.height);
});

test('화면이 적으면 100%까지만', () => {
  expect(fitZoom({ width: 400, height: 300 }, { width: 900, height: 640 })).toBe(1);
});