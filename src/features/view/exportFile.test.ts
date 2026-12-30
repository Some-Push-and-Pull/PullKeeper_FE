import { expect, test } from 'vitest';
import { fileNameOf } from './exportFile';

test('인코딩된 한글 이름과 빈칸을 원래대로 읽음', () => {
  const header = "attachment; filename*=UTF-8''PushMe%20%EC%A7%84%EB%8B%A8_Postman_20261228_1000.json";
  expect(fileNameOf(header, 'Postman.json')).toBe('PushMe 진단_Postman_20261228_1000.json');
});

test('뒤에 다른 값이 이어져도 이름만 읽음', () => {
  expect(fileNameOf("attachment; filename*=UTF-8''a%3Bb.json; size=10", 'Postman.json')).toBe('a;b.json');
});

test('이름이 없으면 기본 이름을 씀', () => {
  expect(fileNameOf(null, 'Postman.json')).toBe('Postman.json');
  expect(fileNameOf('attachment', 'Postman.json')).toBe('Postman.json');
});
