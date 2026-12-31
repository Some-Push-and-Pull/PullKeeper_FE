import type { ReactNode } from 'react';
import { BodyText } from './BodyText';
import { isCutJson, isTextType } from './exchangeText';
import type { Exchange } from './viewApi';
import { sizeText } from './viewText';

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  202: 'Accepted',
  204: 'No Content',
  206: 'Partial Content',
  301: 'Moved Permanently',
  302: 'Found',
  303: 'See Other',
  304: 'Not Modified',
  307: 'Temporary Redirect',
  308: 'Permanent Redirect',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  410: 'Gone',
  413: 'Content Too Large',
  415: 'Unsupported Media Type',
  422: 'Unprocessable Content',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
  502: 'Bad Gateway',
  503: 'Service Unavailable',
  504: 'Gateway Timeout',
};

/** 구조 파악 때 받은 응답 (4.4.4). 지금 다시 보내지 않음 */
export function ApiResponse({ exchange: x }: { exchange: Exchange }) {
  const code = x.statusCode;
  const size = x.resSizeBytes === null ? null : sizeText(x.resSizeBytes);
  const headers = Object.entries(x.resHeaders ?? {});

  return (
    <dl>
      <Line label="요청 주소"><span className="font-mono break-all">{x.url}</span></Line>
      <Line label="코드">
        {code === null ? (
          '응답을 받지 못했습니다.'
        ) : (
          <>
            <strong className={code >= 400 ? 'text-danger' : 'text-success'}>{code}</strong>{' '}
            {[STATUS_TEXT[code], size, x.timeMs !== null && `${x.timeMs} ms`].filter(Boolean).join(', ')}
          </>
        )}
        {(code === 401 || code === 403) && (
          <p className="text-muted">위의 "역할로 보기"를 바꾸면 다른 역할의 응답과 비교할 수 있습니다.</p>
        )}
      </Line>
      {code !== null && (
        <>
          <Line label="받은 시각">{x.recordedAt.slice(0, 16).replace('T', ' ')}, 구조 파악 때 받은 응답</Line>
          <Line label="응답 본문">
            {x.resBody ? (
              <BodyText text={x.resBody} isCutJson={isCutJson(x)} />
            ) : x.resSizeBytes && isTextType(x.resContentType) ? (
              // 받은 본문이 없던 "없음"과 구분
              '응답 본문을 저장하지 못했습니다.'
            ) : x.resSizeBytes ? (
              `파일 응답입니다 (${x.resContentType ?? '형식 모름'}, ${size}). 내용은 표시하지 않습니다.`
            ) : (
              '없음'
            )}
            {x.resBody && x.resTruncated && <p className="mt-1.5 text-warning">앞부분만 저장했습니다.{size && ` 원래 크기 ${size}`}</p>}
          </Line>
          <Line label="응답 헤더">
            {headers.length ? headers.map(([name, value]) => <p key={name} className="font-mono break-all">{name}: {value}</p>) : '없음'}
          </Line>
        </>
      )}
    </dl>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 border-t border-line py-[9px] text-note">
      <dt className="w-[76px] shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}
