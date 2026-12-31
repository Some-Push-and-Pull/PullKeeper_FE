import { readFileSync } from 'node:fs';

/** API 하나의 요청과 응답 (VIEW-008). 예시 값은 exchanges.json에 API 번호별로 저장 */
const samples = JSON.parse(readFileSync(new URL('./exchanges.json', import.meta.url), 'utf8'));

// 엔진처럼 본문은 앞 20,000자까지만 저장
const BODY_LIMIT = 20_000;
const DENIED = {
  UNAUTHORIZED: { status: 401, message: '인증이 필요합니다.' },
  FORBIDDEN: { status: 403, message: '접근 권한이 없습니다.' },
};
const ALIAS = { 1: '관리자 A', 2: '팀장 A', 3: '사원 A' };

/** 역할마다 요청을 보낸 계정과, 비교할 데이터의 주인 (4.4.5) */
const OWNERS = {
  1: [{ id: 11, alias: '관리자 A' }, { id: 31, alias: '사원 A' }],
  2: [{ id: 21, alias: '팀장 A' }, { id: 31, alias: '사원 A' }],
  3: [{ id: 31, alias: '사원 A' }, { id: 32, alias: '사원 B' }],
};

const valueType = (value) => (value !== '' && !Number.isNaN(Number(value)) ? 'number' : 'string');

/** 주소 틀의 변수와 실제 값. 예: /documents/{id}와 /documents/42 → [['id', '42', 2]] */
const pathVars = (template, path) =>
  template.split('/').flatMap((part, i) => (part.startsWith('{') ? [[part.slice(1, -1), path?.split('/')[i] ?? null, i]] : []));

function params(vars, { query = '', reqJson, reqMultipart }) {
  const param = (location, name, value, isRequired = null) => ({
    location,
    name,
    valueType: value === null ? null : valueType(value),
    isRequired,
    exampleValue: value,
  });
  return [
    // 서버처럼 이름이 같은 변수는 하나로 합치고 첫 번째 값을 예시로 사용
    ...vars.filter(([name], i) => vars.findIndex(([n]) => n === name) === i).map(([name, value]) => param('PATH', name, value, true)),
    ...[...new URLSearchParams(query)].map(([name, value]) => param('QUERY', name, value)),
    ...Object.entries(reqJson ?? reqMultipart ?? {}).map(([name, value]) => param('BODY', name, String(value))),
  ];
}

// 엔진은 multipart를 원문대로 저장하고 파일 내용만 <binary>로 줄임. 값이 @로 시작하면 파일 이름
const BOUNDARY = '----mock';
const multipart = (fields) =>
  Object.entries(fields)
    .map(([name, value]) => {
      const file = value.startsWith('@') ? `; filename="${value.slice(1)}"\r\nContent-Type: application/octet-stream` : '';
      return `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${name}"${file}\r\n\r\n${file ? '<binary>' : value}\r\n`;
    })
    .join('') + `--${BOUNDARY}--\r\n`;

function response({ resJson, resFile, repeat, statusCode, isBodyLost }, denied, path) {
  if (!denied && resFile) {
    const [type, size, unit] = resFile.split(/, | /);
    const bytes = Math.round(Number(size) * (unit === 'MB' ? 1024 ** 2 : 1024));
    return { statusCode, resHeaders: { 'Content-Type': type }, resContentType: type, resSizeBytes: bytes, resBody: null, resTruncated: false };
  }
  const value = denied
    ? { status: denied.status, message: denied.message, path }
    : repeat
      ? { ...resJson, content: Array.from({ length: repeat }, (_, i) => ({ ...resJson.content[0], id: i + 1 })) }
      : resJson;
  const body = value ? JSON.stringify(value) : '';
  const type = value ? 'application/json' : null;
  return {
    statusCode: denied?.status ?? statusCode,
    resHeaders: type ? { 'Content-Type': type, 'Cache-Control': 'no-store' } : {},
    resContentType: type,
    resSizeBytes: Buffer.byteLength(body),
    // 엔진이 본문을 저장하지 못하면 크기만 남음
    resBody: isBodyLost && !denied ? null : body.slice(0, BODY_LIMIT) || null,
    resTruncated: body.length > BODY_LIMIT,
  };
}

const NO_RESPONSE = { statusCode: null, resHeaders: null, resContentType: null, resSizeBytes: null, resBody: null, resTruncated: false };

export function endpointDetail(endpoint, role, access, host) {
  const { endpointId, method, path: pathTemplate, blocked, addressOnly } = endpoint;
  const sample = samples[endpointId] ?? {};
  const example = sample.example ?? pathTemplate;
  const vars = pathVars(pathTemplate, addressOnly ? null : example);
  const denied = DENIED[access.result];

  // 첫 번째는 예시 값, 나머지는 같은 API를 다른 값이나 다른 본문으로 부른 요청
  const calls = [{ path: example, sample }];
  for (const [name, , i] of vars) {
    for (const other of sample.others?.[name] ?? []) {
      // 다른 계정의 데이터를 부른 요청. 막는 API면 관리자만 볼 수 있음
      const theirs = other === sample.compare?.value ? sample.compare : null;
      calls.push({
        path: example.split('/').with(i, other).join('/'),
        sample: theirs ? { ...sample, resJson: theirs.resJson } : sample,
        refused: theirs?.isRefused && role.roleId !== 1 ? DENIED.FORBIDDEN : undefined,
      });
    }
  }
  for (const body of sample.otherBodies ?? []) {
    calls.push({ path: example, sample: { ...sample, reqJson: { ...sample.reqJson, ...body }, resJson: { ...sample.resJson, ...body } } });
  }

  const exchange = ({ path, sample, refused = denied }, index) => ({
    exchangeId: endpointId * 100 + role.roleId * 10 + index,
    kind: denied ? 'CROSS_REPLAY' : 'CRAWLED',
    accountAlias: ALIAS[role.roleId] ?? null,
    url: new URL(`https://${host}${path}${sample.query ? `?${sample.query}` : ''}`).href,
    pageUrl: null,
    reqHeaders: {
      Accept: 'application/json, text/plain, */*',
      ...(ALIAS[role.roleId] && { Authorization: `Bearer mock-token-${role.roleId}` }),
      ...(sample.reqJson && { 'Content-Type': 'application/json' }),
      ...(sample.reqMultipart && { 'Content-Type': `multipart/form-data; boundary=${BOUNDARY}` }),
    },
    reqBodyType: sample.reqJson ? 'JSON' : sample.reqMultipart ? 'MULTIPART' : 'NONE',
    reqBody: sample.reqJson
      ? JSON.stringify(sample.reqJson)
      : sample.reqMultipart
        ? multipart(sample.reqMultipart)
        : null,
    ...(blocked && !denied ? NO_RESPONSE : response(sample, refused, path)),
    timeMs: blocked && !denied ? null : refused ? 14 : 46,
    blockReason: blocked && !denied ? 'DANGEROUS' : null,
    recordedAt: `2026-12-28T10:0${role.roleId}:00`,
  });

  return { endpointId, method, host, pathTemplate, params: params(vars, sample), access, exchanges: addressOnly ? [] : calls.map(exchange) };
}

/** 본인과 타인 데이터로 부른 결과 비교 (VIEW-009). exchanges.json에 compare가 있는 API만 비교할 것이 있음 */
export function endpointComparisons(endpoint, role, access, host) {
  const compare = samples[endpoint.endpointId]?.compare;
  const empty = (emptyReason) => ({ callerAlias: null, comparisons: [], emptyReason });
  // 실제로는 실행 전체가 같은 값. 안내를 볼 수 있게 API 하나에만 넣음
  if (compare?.isOnlyAccount) return empty('NO_OTHER_ACCOUNT');
  if (!compare || !OWNERS[role.roleId]) return empty('NO_RECORD');

  const [caller, other] = OWNERS[role.roleId];
  const { exchanges } = endpointDetail(endpoint, role, access, host);
  const theirs = exchanges.find((x) => x.url.split(/[/?]/).includes(compare.value));
  const row = (owner, isEstimated, exchange) => ({ ownerAccountId: owner.id, ownerAlias: owner.alias, isMine: owner === caller, isEstimated, exchange });
  return {
    callerAlias: caller.alias,
    comparisons: [...(compare.hasNoMine ? [] : [row(caller, false, exchanges[0])]), row(other, !!compare.isEstimated, theirs)],
    emptyReason: null,
  };
}
