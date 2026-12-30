import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Method } from '../../components/Badge';
import { ApiDetail } from './ApiDetail';
import type { Endpoint } from './viewApi';
import { AccessTag } from './ViewTag';
import { accessOf, deniedText, paramText, sourceText } from './viewText';

export const API_HEAD = [
  { label: '메서드', width: '7%' },
  { label: '주소', width: '42%' },
  { label: '부르는 곳', width: '31%' },
  { label: '보내는 값', width: '20%' },
];

/** 이 API를 부르는 화면 하나. to는 지도에서 그 화면을 고르는 주소 */
export interface Caller {
  route: string;
  text: string;
  to: string;
}

interface Props {
  endpoint: Endpoint;
  roleId: number;
  callers: Caller[];
  /** 화면 상세에서만 씀. "부르는 곳"에 화면 주소 대신 언제 부르는지만 표시 */
  when?: string;
}

/** API 한 줄 (4.4.1). 누르면 바로 아래에 수집 출처(4.4.6)와 요청, 응답(4.4.2)을 펼침 */
export function ApiRow({ endpoint, roleId, callers, when }: Props) {
  const [open, setOpen] = useState(false);
  const access = accessOf(endpoint, roleId);
  const denied = deniedText(access);

  return (
    <>
      {/* 줄 어디를 눌러도 펼침. 키보드로는 주소의 버튼을 사용 */}
      <tr aria-selected={open} onClick={() => setOpen(!open)} className={`cursor-pointer ${denied ? 'text-muted' : ''}`}>
        <td><Method>{endpoint.method}</Method></td>
        <th scope="row">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button type="button" aria-expanded={open} className="text-left font-mono text-note font-normal break-all">
              {endpoint.pathTemplate}
            </button>
            <AccessTag access={access} />
          </span>
        </th>
        <td className="text-note">
          {when ?? (callers.length ? callers.map((c) => <p key={c.to}><span className="break-all">{c.route}</span> {c.text}</p>) : '없음')}
        </td>
        <td className="text-note break-words">{paramText(endpoint.paramNames)}</td>
      </tr>
      {open && (
        <tr data-detail>
          <td colSpan={API_HEAD.length}>
            <div className="space-y-[18px] pt-[7px] pb-[11px]">
              <dl className="flex flex-wrap gap-x-6 gap-y-1 text-note">
                {denied && (
                  <div className="flex gap-2">
                    <dt className="text-muted">막힌 이유</dt>
                    <dd>{denied}</dd>
                  </div>
                )}
                <div className="flex gap-2">
                  <dt className="text-muted">수집 출처</dt>
                  <dd>
                    {sourceText(endpoint.sources)}
                    {endpoint.recordState === 'ADDRESS_ONLY' && <span className="ml-2 text-warning">주소만 찾음</span>}
                  </dd>
                </div>
                {!!callers.length && (
                  <div className="flex gap-2">
                    <dt className="shrink-0 text-muted">부르는 화면</dt>
                    <dd className="flex flex-wrap gap-x-3">
                      {callers.map((c) => <Link key={c.to} to={c.to} className="font-mono break-all underline hover:text-brand">{c.route}</Link>)}
                    </dd>
                  </div>
                )}
              </dl>
              <ApiDetail endpoint={endpoint} roleId={roleId} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
