import { useState } from 'react';
import { Failed, Loading } from '../../components/States';
import { Table } from '../../components/Table';
import { ApiRow } from './ApiRow';
import { HiddenCount, HideDenied } from './HideDenied';
import { useViewParams } from './useViewParams';
import { useEndpoints, useScreenDetail, useScreens, type Endpoint, type ScreenEndpoint, type ScreenSummary } from './viewApi';
import { callerText, isDenied } from './viewText';

const HEAD = [
  { label: '메서드', width: '76px' },
  { label: '주소' },
  { label: '부르는 곳', width: '142px' },
  { label: '보내는 값', width: '122px' },
];

/** 고른 화면이 부르는 API 표 (4.3.1). 공통 요청은 표 아래에 접어 둠 */
export function ScreenApis({ runId, screen, roleId }: { runId: number; screen: ScreenSummary; roleId: number }) {
  const { searchWith, isHiding } = useViewParams();
  const detail = useScreenDetail(screen.screenId);
  const endpoints = useEndpoints(runId);
  const screens = useScreens(runId);
  const [isCommonOpen, setIsCommonOpen] = useState(false);

  if (detail.isPending || endpoints.isPending) return <Loading rows={3} />;
  if (detail.isError || endpoints.isError) {
    const retry = () => {
      if (detail.isError) detail.refetch();
      if (endpoints.isError) endpoints.refetch();
    };
    return <Failed message="화면 정보를 불러오지 못했습니다." error={detail.error ?? endpoints.error} onRetry={retry} />;
  }

  const calls = detail.data.endpoints.flatMap((call) => {
    const endpoint = endpoints.data.find((e) => e.endpointId === call.endpointId);
    return endpoint ? [{ call, endpoint }] : [];
  });
  const shown = calls.filter((c) => !isHiding || !isDenied(c.endpoint, roleId));
  const own = shown.filter((c) => !c.call.isCommon);
  const common = shown.filter((c) => c.call.isCommon);

  if (!calls.length) {
    // 아무 역할도 들어가지 못한 화면은 API가 없는 화면인지 알 수 없음
    const isEntered = screen.views.some((v) => v.access === 'ENTERED');
    return <p className="p-8 text-center text-muted">{isEntered ? '이 화면은 API를 부르지 않습니다' : '찾은 API가 없습니다.'}</p>;
  }

  const row = ({ call, endpoint }: { call: ScreenEndpoint; endpoint: Endpoint }) => (
    <ApiRow
      key={endpoint.endpointId}
      endpoint={endpoint}
      roleId={roleId}
      when={callerText(call)}
      callers={endpoint.screenIds.map((id) => ({
        route: screens.data?.find((s) => s.screenId === id)?.routeTemplate ?? `화면 ${id}`,
        text: '',
        to: searchWith({ view: 'map', screen: id }),
      }))}
    />
  );

  return (
    <div className="-mt-1.5">
      <HideDenied />
      {!!shown.length && (
        <Table head={HEAD} minWidth={440} dense>
          {own.map(row)}
          {!!common.length && (
            <tr data-group>
              <th scope="rowgroup" colSpan={HEAD.length}>
                <button type="button" aria-expanded={isCommonOpen} onClick={() => setIsCommonOpen(!isCommonOpen)} className="flex w-full items-center gap-2 text-left text-note font-normal">
                  <span aria-hidden>{isCommonOpen ? '▾' : '▸'}</span>
                  공통 요청 {common.length}개, 여러 화면에서 반복되는 요청
                </button>
              </th>
            </tr>
          )}
          {isCommonOpen && common.map(row)}
        </Table>
      )}
      <HiddenCount count={calls.length - shown.length} />
    </div>
  );
}
