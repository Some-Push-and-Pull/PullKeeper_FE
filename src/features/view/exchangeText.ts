import type { EndpointDetail, EndpointParam, Exchange } from './viewApi';
import { LOCATION_LABEL, typeText } from './viewText';

/** 저장된 요청에서 파라미터 값과 본문을 뽑는 곳 (4.4.3) */

/** 저장된 헤더 이름은 소문자일 수도 있어 대소문자를 구분하지 않음 */
const header = (x: Exchange, name: string) =>
  Object.entries(x.reqHeaders).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1];

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function valueOf(x: Exchange, { location, name }: EndpointParam, pathTemplate: string): string | undefined {
  if (location === 'HEADER') return header(x, name);
  if (location === 'COOKIE') {
    const pair = header(x, 'Cookie')?.split(/;\s*/).find((c) => c.startsWith(`${name}=`));
    return pair?.slice(name.length + 1);
  }
  if (location === 'BODY' || !URL.canParse(x.url)) return undefined;

  const url = new URL(x.url);
  if (location === 'QUERY') return url.searchParams.has(name) ? url.searchParams.getAll(name).join(', ') : undefined;
  const at = pathTemplate.split('/').indexOf(`{${name}}`);
  const part = at < 0 ? undefined : url.pathname.split('/')[at];
  return part === undefined ? undefined : decode(part);
}

export interface ParamRow {
  key: string;
  name: string;
  type: string;
  location: string;
  isRequired: boolean;
  /** 이 요청에 없던 값이면 undefined */
  value: string | undefined;
  /** 같은 API를 다른 값으로 부른 요청. index는 exchanges의 순서 */
  others: { value: string; index: number }[];
}

/** 고른 요청의 파라미터 표. 요청이 없으면 이름과 예시 값만 보여 줌 */
export function paramRows({ params, exchanges, pathTemplate }: EndpointDetail, index: number): ParamRow[] {
  const picked = exchanges[index];
  // 본문의 값은 요청 본문에 보이므로 뺌. 요청이 없으면 볼 곳이 없어 표에 둠
  const listed = params.filter((p) => !picked || p.location !== 'BODY');
  const isListed = (name: string) => listed.some((p) => p.location === 'HEADER' && p.name.toLowerCase() === name.toLowerCase());
  // 로그인에 쓰는 헤더는 params에 없어도 한 줄씩 더함. 가리지 않음
  const login = ['Authorization', 'Cookie']
    .filter((name) => picked && header(picked, name) !== undefined && !isListed(name))
    .map((name): EndpointParam => ({ location: 'HEADER', name, valueType: 'string', isRequired: null, exampleValue: null }));

  return [...listed, ...login].map((p) => {
    const values = exchanges.map((x) => valueOf(x, p, pathTemplate));
    const value = picked ? values[index] : (p.exampleValue ?? undefined);
    return {
      key: `${p.location} ${p.name}`,
      name: p.name,
      type: typeText(p.valueType),
      location: LOCATION_LABEL[p.location],
      isRequired: !!p.isRequired,
      value,
      others: values.flatMap((other, i) =>
        other !== undefined && other !== value && values.indexOf(other) === i ? { value: other, index: i } : [],
      ),
    };
  });
}

/** 파라미터의 "다른 값"으로 고를 수 없는 요청이 있는지. 본문만 다르거나 똑같은 요청을 여러 번 보낸 경우 */
export function hasMoreRequests(rows: ParamRow[], index: number, count: number): boolean {
  return new Set([index, ...rows.flatMap((p) => p.others.map((o) => o.index))]).size < count;
}

const JSON_TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g;

/** JSON이면 줄을 맞춘 글자, 아니면 null. 큰 숫자와 10.0이 바뀌지 않게 값은 원문 그대로 두고 줄만 나눔 */
export function prettyJson(text: string): string | null {
  try {
    JSON.parse(text);
  } catch {
    return null;
  }

  const tokens = text.match(JSON_TOKEN) ?? [];
  let depth = 0;
  const line = () => `\n${'  '.repeat(depth)}`;
  const isOpen = (token?: string) => token === '{' || token === '[';
  const isClose = (token?: string) => token === '}' || token === ']';
  return tokens
    .map((token, i) => {
      if (token === ':') return ': ';
      if (token === ',') return `,${line()}`;
      if (isOpen(token)) {
        depth += 1;
        return isClose(tokens[i + 1]) ? token : token + line();
      }
      if (isClose(token)) {
        depth -= 1;
        return isOpen(tokens[i - 1]) ? token : line() + token;
      }
      return token;
    })
    .join('');
}

/** multipart 원문을 첫 줄의 구분선으로 나눔. 파일은 내용이 저장되지 않아 이름만 표시 */
function multipartText(body: string): string {
  const text = body.replaceAll('\r\n', '\n');
  const parts = text.split(text.split('\n', 1)[0]).flatMap((part) => {
    const name = /[;\s]name="([^"]*)"/i.exec(part)?.[1];
    if (name === undefined) return [];
    const file = /filename="([^"]*)"/i.exec(part)?.[1];
    const value = part.slice(part.indexOf('\n\n') + 2).replace(/\n$/, '');
    return `${name}: ${file === undefined ? value : `${file} (파일)`}`;
  });
  return parts.join('\n') || body;
}

const BODY_TYPE: Record<string, string> = {
  JSON: 'application/json',
  FORM: 'application/x-www-form-urlencoded',
  MULTIPART: 'multipart/form-data',
  TEXT: 'text/plain',
  BINARY: 'application/octet-stream',
};

/** 요청 본문과 형식. 본문을 보내지 않는 API면 null */
export function requestBody(x: Exchange): { type: string; text: string } | null {
  if (x.reqBodyType === 'NONE') return null;
  const type = header(x, 'Content-Type')?.split(';')[0] ?? BODY_TYPE[x.reqBodyType] ?? x.reqBodyType;
  const body = x.reqBody ?? '';
  if (!body) return { type, text: '저장된 내용이 없습니다.' };
  if (x.reqBodyType === 'JSON') return { type, text: prettyJson(body) ?? body };
  if (x.reqBodyType === 'FORM') return { type, text: [...new URLSearchParams(body)].map(([name, value]) => `${name}: ${value}`).join('\n') };
  if (x.reqBodyType === 'MULTIPART') return { type, text: multipartText(body) };
  return { type, text: body };
}
