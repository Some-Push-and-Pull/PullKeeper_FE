import { expect, test } from 'vitest';
import { compareButtons, hasMoreRequests, isCutJson, isTextType, paramRows, prettyJson, requestBody } from './exchangeText';
import type { Comparison, EndpointDetail, EndpointParam, Exchange } from './viewApi';

const exchange = (values: Partial<Exchange>) =>
  ({ url: 'https://pushme.lab/api/documents/42', reqHeaders: {}, reqBodyType: 'NONE', reqBody: null, ...values }) as Exchange;
const param = (location: EndpointParam['location'], name: string, exampleValue: string | null = null): EndpointParam => ({
  location, name, exampleValue, valueType: 'string', isRequired: null,
});
const detail = (params: EndpointParam[], exchanges: Exchange[]) =>
  ({ pathTemplate: '/api/documents/{id}', params, exchanges }) as EndpointDetail;

test('고른 요청의 주소, 헤더, 쿠키에서 값을 뽑음', () => {
  const x = exchange({
    url: 'https://pushme.lab/api/documents/%EB%AC%B8%EC%84%9C?keyword=&tag=a&tag=b',
    reqHeaders: { cookie: 'sid=a=b; theme=dark', 'x-team': '3' },
  });
  const params = [param('PATH', 'id'), param('QUERY', 'keyword'), param('QUERY', 'tag'), param('QUERY', 'page'), param('HEADER', 'X-Team'), param('COOKIE', 'sid')];
  expect(paramRows(detail(params, [x]), 0).map((p) => p.value)).toEqual(['문서', '', 'a, b', undefined, '3', 'a=b', 'sid=a=b; theme=dark']);
});

test('이름이 같은 경로 변수는 주소 틀의 순서대로 한 줄씩 나눔', () => {
  const pathTemplate = '/api/documents/{id}/files/{uuid}/versions/{id}';
  const params = [param('PATH', 'id', '42'), param('PATH', 'uuid', 'a-1'), param('QUERY', 'page')];
  const xs = ['42/files/a-1/versions/3', '42/files/a-1/versions/4'].map((path) => exchange({ url: `https://pushme.lab/api/documents/${path}?page=0` }));

  const rows = paramRows({ ...detail(params, xs), pathTemplate }, 0);
  expect(rows.map((p) => [p.name, p.value])).toEqual([['id', '42'], ['uuid', 'a-1'], ['id', '3'], ['page', '0']]);
  expect(rows.map((p) => p.others)).toEqual([[], [], [{ value: '4', index: 1 }], []]);
  expect(new Set(rows.map((p) => p.key)).size).toBe(4);
  expect(hasMoreRequests(rows, 0, 2)).toBe(false);

  // 요청이 없으면 예시 값은 첫 줄에만 있음
  expect(paramRows({ ...detail(params, []), pathTemplate }, 0).map((p) => p.value)).toEqual(['42', 'a-1', undefined, undefined]);
});

test('주소 틀에 없는 경로 변수도 빠뜨리지 않음', () => {
  expect(paramRows(detail([param('PATH', 'code')], [exchange({})]), 0).map((p) => [p.name, p.value])).toEqual([['code', undefined]]);
});

test('JSON과 글자 형식만 글자 응답으로 봄', () => {
  expect(['application/json', 'application/json;charset=UTF-8', 'application/problem+json', 'text/html; charset=utf-8', 'TEXT/PLAIN'].every(isTextType)).toBe(true);
  expect(['application/pdf', 'image/png', 'application/octet-stream', '', null].some(isTextType)).toBe(false);
});

test('다른 값은 겹치지 않게 모으고 그 요청의 순서를 함께 줌', () => {
  const xs = ['42', '38', '38', '51'].map((id) => exchange({ url: `https://pushme.lab/api/documents/${id}` }));
  expect(paramRows(detail([param('PATH', 'id')], xs), 0)[0].others).toEqual([{ value: '38', index: 1 }, { value: '51', index: 3 }]);
  expect(paramRows(detail([param('PATH', 'id')], xs), 3)[0]).toMatchObject({ value: '51', others: [{ value: '42' }, { value: '38' }] });
});

test('본문의 값은 표에서 빼고, 요청이 없으면 예시 값과 함께 둠', () => {
  const params = [param('PATH', 'id', '1'), param('BODY', 'title', '제목')];
  expect(paramRows(detail(params, [exchange({})]), 0).map((p) => p.name)).toEqual(['id']);
  expect(paramRows(detail(params, []), 0).map((p) => p.value)).toEqual(['1', '제목']);
});

test('로그인 헤더는 이미 있으면 다시 더하지 않음', () => {
  const x = exchange({ reqHeaders: { authorization: 'Bearer t' } });
  expect(paramRows(detail([], [x]), 0).map((p) => [p.name, p.value])).toEqual([['Authorization', 'Bearer t']]);
  expect(paramRows(detail([param('HEADER', 'authorization')], [x]), 0)).toHaveLength(1);
});

test('요청 본문을 형식에 맞게 나눔', () => {
  expect(requestBody(exchange({}))).toBeNull();
  expect(requestBody(exchange({ reqBodyType: 'JSON', reqBody: '{"a":1}' }))?.text).toBe('{\n  "a": 1\n}');
  expect(requestBody(exchange({ reqBodyType: 'JSON', reqBody: '{"a":' }))?.text).toBe('{"a":');
  expect(requestBody(exchange({ reqBodyType: 'FORM', reqBody: 'a=1&b=%EA%B0%80+c' }))?.text).toBe('a: 1\nb: 가 c');
});

test('multipart는 이름과 값으로 나누고 파일은 이름만 표시', () => {
  const reqBody =
    '--x\r\nContent-Disposition: form-data; name="title"\r\n\r\n첫 줄\r\n--- 둘째 줄\r\n' +
    '--x\r\nContent-Disposition: form-data; name="files"; filename="a.pdf"\r\nContent-Type: application/pdf\r\n\r\n<binary>\r\n--x--\r\n';
  const body = requestBody(exchange({ reqBodyType: 'MULTIPART', reqBody, reqHeaders: { 'content-type': 'multipart/form-data; boundary=x' } }));
  expect(body).toEqual({ type: 'multipart/form-data', text: 'title: 첫 줄\n--- 둘째 줄\nfiles: a.pdf (파일)' });
});

test('본문만 다르거나 똑같은 요청은 "다른 값"에 없으므로 따로 고르게 함', () => {
  const more = (xs: Exchange[]) => hasMoreRequests(paramRows(detail([param('PATH', 'id')], xs), 0), 0, xs.length);
  const at = (id: number, reqBody: string | null = null) => exchange({ url: `https://pushme.lab/api/documents/${id}`, reqBodyType: reqBody ? 'JSON' : 'NONE', reqBody });
  expect(more([at(42)])).toBe(false);
  expect(more([at(42), at(38), at(51)])).toBe(false);
  expect(more([at(42, '{"a":1}'), at(42, '{"a":2}')])).toBe(true);
  expect(more([at(42), at(42)])).toBe(true);
  expect(more([at(42), at(38), at(38)])).toBe(true);
});

test('Pretty는 줄만 나누고 숫자와 칸의 순서를 바꾸지 않음', () => {
  expect(prettyJson('{"id":7234567890123456789,"price":10.0}')).toBe('{\n  "id": 7234567890123456789,\n  "price": 10.0\n}');
  expect(prettyJson('{"b":1e2,"2":-0.50,"1":[],"a":{}, "a":[ ]}')).toBe('{\n  "b": 1e2,\n  "2": -0.50,\n  "1": [],\n  "a": {},\n  "a": []\n}');
  expect(prettyJson('{"글":"a, b: {\\"c\\"} [1]\\\\","n":null}')).toBe('{\n  "글": "a, b: {\\"c\\"} [1]\\\\",\n  "n": null\n}');
  expect(prettyJson('7234567890123456789')).toBe('7234567890123456789');
  expect(prettyJson('{"a":')).toBeNull();

  const plain = { list: [1, 'a', true, null, [], {}, [[2], { b: 'c' }]], text: '줄\n바꿈 "따옴표" \\' };
  expect(prettyJson(JSON.stringify(plain))).toBe(JSON.stringify(plain, null, 2));
});

test('앞부분만 저장된 JSON도 잘린 곳까지 줄을 맞춤', () => {
  expect(prettyJson('{"a":[{"b":1},{"b":', true)).toBe('{\n  "a": [\n    {\n      "b": 1\n    },\n    {\n      "b": ');
  expect(prettyJson('{"글":"가, 나: {', true)).toBe('{\n  "글": "가, 나: {');
  expect(prettyJson('["a\\', true)).toBe('[\n  "a\\');
  expect(prettyJson('<html>', true)).toBeNull();
  expect(prettyJson('{"a":1}]}}[{"b":', true)).toBeNull();

  const cut = (resContentType: string | null, resTruncated = true) => isCutJson(exchange({ resContentType, resTruncated }));
  expect(cut('application/json; charset=utf-8')).toBe(true);
  expect(cut('application/json', false)).toBe(false);
  expect(cut('text/plain')).toBe(false);
  expect(cut(null)).toBe(false);
});

test('비교 버튼은 서버가 준 순서대로 두고 요청 번호로 찾음', () => {
  const xs = [9001, 9007, 9014].map((exchangeId) => exchange({ exchangeId }));
  const row = (ownerAccountId: number, ownerAlias: string, x: Exchange, isEstimated = false): Comparison => ({
    ownerAccountId, ownerAlias, isMine: ownerAccountId === 21, isEstimated, exchange: x,
  });
  expect(compareButtons([row(21, '사원 A', xs[0]), row(22, '사원 B', { ...xs[2] }, true)], xs)).toEqual([
    { key: 21, text: '사원 A의 데이터', isEstimated: false, index: 0 },
    { key: 22, text: '사원 B의 데이터', isEstimated: true, index: 2 },
  ]);
  // 남의 데이터만 불렀으면 본인 버튼이 없음
  expect(compareButtons([row(22, '사원 B', xs[1])], xs).map((b) => b.index)).toEqual([1]);
  expect(compareButtons([], xs)).toEqual([]);
});
