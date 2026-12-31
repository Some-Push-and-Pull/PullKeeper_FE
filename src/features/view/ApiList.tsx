import { Fragment, useState } from 'react';
import { Button } from '../../components/Button';
import { inputClass } from '../../components/Field';
import { Empty, Failed, Loading } from '../../components/States';
import { Table } from '../../components/Table';
import { AccessTable } from './AccessTable';
import { API_HEAD, ApiRow } from './ApiRow';
import { HiddenCount, HideDenied } from './HideDenied';
import { useRole } from './useRole';
import { useViewParams } from './useViewParams';
import { useEndpoints, useScreenDetails, useScreens, type Endpoint } from './viewApi';
import { callableText, callerText, isDenied } from './viewText';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const MODES = [
  { value: 'folder', label: '목록' },
  { value: 'access', label: '권한 표' },
];
const folderOf = (e: Endpoint) => e.folderPath || '/';

/** 화면과 상관없이 찾은 API를 모두 보여 주는 목록 (4.4.1)과 권한 표 (4.2.3) */
export function ApiList({ runId }: { runId: number }) {
  const endpoints = useEndpoints(runId);
  const { isTable, change } = useViewParams();

  if (endpoints.isPending) return <Loading rows={6} />;
  if (endpoints.isError) {
    return <Failed message="API 목록을 불러오지 못했습니다." error={endpoints.error} onRetry={() => endpoints.refetch()} />;
  }
  return (
    // 디자인처럼 탭 아래를 모두 흰 바탕으로 채움. 211px은 경로 줄, 프로젝트 상단, 역할로 보기의 높이
    <section aria-label="전체 API 목록" className="-m-6 min-h-[calc(100vh-211px-var(--notice,0px))] space-y-3 bg-surface p-6">
      <div role="group" aria-label="보는 방법" className="flex w-fit rounded-md bg-canvas p-0.5">
        {MODES.map((m) => {
          const picked = isTable === (m.value === 'access');
          return (
            <button
              key={m.value}
              type="button"
              aria-pressed={picked}
              onClick={() => change({ list: m.value })}
              className={`h-8 rounded-md px-3 text-sm -outline-offset-2 ${picked ? 'bg-brand text-on-brand' : 'hover:bg-line'}`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      {isTable && <AccessTable runId={runId} endpoints={endpoints.data} />}
      {/* 권한 표를 보고 돌아와도 거르기와 펼친 폴더가 남도록 지우지 않고 감춤 */}
      <div hidden={isTable} className="space-y-3">
        <Folders runId={runId} endpoints={endpoints.data} />
      </div>
    </section>
  );
}

function Folders({ runId, endpoints }: { runId: number; endpoints: Endpoint[] }) {
  const { searchWith, isHiding } = useViewParams();
  const [text, setText] = useState('');
  const [method, setMethod] = useState('');
  const [opened, setOpened] = useState<string[]>([]);

  const query = text.trim().toLowerCase();
  const filtering = !!query || !!method;
  // "post"처럼 메서드 이름을 그대로 적으면 메서드로만 거름. 주소의 /posts까지 섞이지 않게 함
  const isMethod = METHODS.includes(query.toUpperCase());
  const matches = (e: Endpoint) =>
    isMethod ? e.method.toLowerCase() === query : `${e.method} ${e.pathTemplate}`.toLowerCase().includes(query);
  const roleId = useRole(runId, endpoints[0]?.access ?? []);
  const found = endpoints.filter((e) => (!method || e.method === method) && matches(e));
  const shown = found.filter((e) => !isHiding || !isDenied(e, roleId));
  const folders = [...new Set(shown.map(folderOf))];
  // 거르는 동안에는 결과가 바로 보이도록 폴더를 모두 펼침
  const isOpen = (folder: string) => filtering || opened.includes(folder);

  // 부르는 계기는 화면 상세(VIEW-004)에만 있어, 펼친 폴더의 화면만 골라 조회
  const screens = useScreens(runId);
  const details = useScreenDetails([...new Set(shown.filter((e) => isOpen(folderOf(e))).flatMap((e) => e.screenIds))]);

  const callersOf = (e: Endpoint) =>
    e.screenIds.map((id) => {
      const found = details.data.find((d) => d.screenId === id)?.endpoints.find((x) => x.endpointId === e.endpointId);
      return {
        route: screens.data?.find((s) => s.screenId === id)?.routeTemplate ?? `화면 ${id}`,
        text: found ? callerText(found) : '',
        to: searchWith({ view: 'map', screen: id }),
      };
    });

  const toggle = (folder: string) =>
    setOpened(opened.includes(folder) ? opened.filter((f) => f !== folder) : [...opened, folder]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-[18px] gap-y-2.5">
        <input
          type="search"
          aria-label="주소나 메서드로 거르기"
          placeholder="주소나 메서드로 찾기"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className={`${inputClass()} max-w-80`}
        />
        <select aria-label="메서드 고르기" value={method} onChange={(e) => setMethod(e.target.value)} className={`${inputClass()} h-9 max-w-[102px] px-2! text-note`}>
          <option value="">모든 메서드</option>
          {METHODS.map((m) => <option key={m}>{m}</option>)}
        </select>
        <HideDenied />
        <p role="status" className="text-note">
          {callableText(endpoints, roleId)}{filtering && `, 찾은 API ${found.length}개`}
        </p>
      </div>

      {(screens.isError || details.isError) && (
        <div role="alert" className="flex items-center gap-3 text-note">
          <span className="text-danger">부르는 곳을 일부 불러오지 못했습니다.</span>
          <Button variant="secondary" onClick={() => { if (screens.isError) screens.refetch(); details.retry(); }}>다시 시도</Button>
        </div>
      )}

      {!!shown.length && (
        <Table head={API_HEAD} minWidth={860} dense>
          {folders.map((folder) => {
            const items = shown.filter((e) => folderOf(e) === folder);
            return (
              <Fragment key={folder}>
                <tr data-group>
                  <th scope="rowgroup" colSpan={API_HEAD.length}>
                    <button type="button" disabled={filtering} aria-expanded={isOpen(folder)} onClick={() => toggle(folder)} className="flex w-full items-center gap-2 text-left">
                      <span aria-hidden className="text-note font-normal">{isOpen(folder) ? '▾' : '▸'}</span>
                      <span className="font-mono text-note">{folder}</span>
                      <span className="text-note font-normal">{callableText(endpoints.filter((e) => folderOf(e) === folder), roleId)}</span>
                    </button>
                  </th>
                </tr>
                {isOpen(folder) && items.map((e) => <ApiRow key={e.endpointId} endpoint={e} roleId={roleId} callers={callersOf(e)} />)}
              </Fragment>
            );
          })}
        </Table>
      )}
      <HiddenCount count={found.length - shown.length} />
      {!found.length && (
        <Empty title={filtering ? '맞는 API가 없습니다.' : '찾은 API가 없습니다.'} />
      )}
    </>
  );
}
