import { useState } from 'react';
import { Failed } from '../../components/States';
import { ApiResponse } from './ApiResponse';
import { CODE } from './BodyText';
import { DataCompare } from './DataCompare';
import { hasMoreRequests, paramRows, requestBody, type ParamRow } from './exchangeText';
import { useEndpointComparisons, useEndpointDetail, type Endpoint, type EndpointDetail } from './viewApi';
import { BLOCK_LABEL } from './viewText';

const NOTE = 'text-note text-muted';

/** 펼친 줄의 파라미터, 요청 본문, 응답 (4.4.2) */
export function ApiDetail({ endpoint, roleId }: { endpoint: Endpoint; roleId: number }) {
  const detail = useEndpointDetail(endpoint.endpointId, roleId);
  const comparison = useEndpointComparisons(endpoint.endpointId, roleId);

  if (detail.isPending) return <p role="status" className={NOTE}>불러오는 중</p>;
  if (detail.isError) {
    return <Failed message="요청과 응답을 불러오지 못했습니다." error={detail.error} onRetry={() => detail.refetch()} />;
  }
  // 역할이 바뀌면 고른 요청을 첫 번째로 되돌림
  return <Exchanges key={roleId} detail={detail.data} comparison={comparison} addressOnly={endpoint.recordState === 'ADDRESS_ONLY'} />;
}

interface ExchangesProps {
  detail: EndpointDetail;
  comparison: ReturnType<typeof useEndpointComparisons>;
  addressOnly: boolean;
}

function Exchanges({ detail, comparison, addressOnly }: ExchangesProps) {
  const [index, setIndex] = useState(0);
  const exchange = detail.exchanges[index];
  const body = exchange && requestBody(exchange);
  const rows = paramRows(detail, index);

  return (
    <>
      {hasMoreRequests(rows, index, detail.exchanges.length) && (
        <div role="group" aria-label="모은 요청" className="flex flex-wrap items-baseline gap-x-3 text-note">
          <span className="text-muted">모은 요청 {detail.exchanges.length}개</span>
          {detail.exchanges.map((x, i) => (
            <button key={x.exchangeId} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} className={i === index ? 'font-bold' : 'underline hover:text-brand'}>
              요청 {i + 1}
            </button>
          ))}
        </div>
      )}

      <section>
        <h3 className="mb-2 font-bold">파라미터</h3>
        {!exchange && <p className={NOTE}>{addressOnly ? '주소만 찾은 API라 모은 값이 없습니다.' : '이 역할로 보낸 요청이 없습니다.'}</p>}
        <Params rows={rows} onPick={setIndex} />
      </section>

      {body && (
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 className="font-bold">요청 본문</h3>
            <span className={NOTE}>{body.type}</span>
          </div>
          <pre className={CODE}>{body.text}</pre>
        </section>
      )}

      <section>
        <div className="mb-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <h3 className="font-bold">응답</h3>
          <DataCompare comparison={comparison} exchanges={detail.exchanges} index={index} onPick={setIndex} />
        </div>
        {exchange?.blockReason ? (
          <p className="rounded-md border border-dashed border-line-strong p-3 text-note">
            보내지 않아 응답이 없습니다. 막은 이유: {BLOCK_LABEL[exchange.blockReason] ?? exchange.blockReason}
          </p>
        ) : exchange ? (
          <ApiResponse key={exchange.exchangeId} exchange={exchange} />
        ) : (
          <p className={NOTE}>{addressOnly ? '주소만 찾은 API라 받은 응답이 없습니다.' : '이 역할로 받은 응답이 없습니다.'}</p>
        )}
      </section>
    </>
  );
}

function Params({ rows, onPick }: { rows: ParamRow[]; onPick: (index: number) => void }) {
  const [opened, setOpened] = useState<string[]>([]);
  const toggle = (key: string) => setOpened(opened.includes(key) ? opened.filter((k) => k !== key) : [...opened, key]);

  if (!rows.length) return <p className={NOTE}>보내는 파라미터가 없습니다.</p>;
  return (
    <table className="w-full table-fixed text-left align-top text-note [&_td]:py-[7px] [&_td]:pr-2.5 [&_th]:py-[7px] [&_th]:pr-2.5 [&_tr]:align-top">
      <thead className="text-muted [&_th]:font-normal">
        <tr>
          <th scope="col" className="w-[35%]">이름</th>
          <th scope="col" className="w-[66px]">형식</th>
          <th scope="col" className="w-[66px]">위치</th>
          <th scope="col">값</th>
        </tr>
      </thead>
      <tbody className="[&_tr]:border-t [&_tr]:border-line">
        {rows.map((p) => (
          <tr key={p.key}>
            <th scope="row" className="font-normal">
              <strong className="break-all">{p.name}</strong>
              {p.isRequired && <span className="ml-1.5 text-xs whitespace-nowrap text-danger">필수</span>}
            </th>
            <td>{p.type}</td>
            <td>{p.location}</td>
            <td>
              {p.value ? <span className="font-mono break-all">{p.value}</span> : <span className="text-muted">{p.value === '' ? '빈 값' : '없음'}</span>}
              {!!p.others.length && (
                <button type="button" aria-expanded={opened.includes(p.key)} onClick={() => toggle(p.key)} className="ml-1 px-1 text-xs whitespace-nowrap underline">
                  다른 값 {p.others.length}개
                </button>
              )}
              {opened.includes(p.key) && !!p.others.length && (
                <ul className="mt-1 flex flex-wrap gap-x-3">
                  {p.others.map((o) => (
                    <li key={o.index}>
                      <button type="button" title="이 값으로 보낸 요청과 응답 보기" onClick={() => onPick(o.index)} className="text-left font-mono break-all underline hover:text-brand">
                        {o.value || '빈 값'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
