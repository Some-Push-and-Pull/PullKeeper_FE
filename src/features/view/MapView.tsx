import { useState } from 'react';
import { Empty, Failed, Loading } from '../../components/States';
import { layoutScreens } from './layoutScreens';
import { PANEL_WIDTH, PanelDivider, panelWidth } from './PanelDivider';
import { ScreenMap } from './ScreenMap';
import { ScreenPanel } from './ScreenPanel';
import { useRole } from './useRole';
import { CLOSED, useViewParams } from './useViewParams';
import { useScreens, type ScreenSummary } from './viewApi';

/** 화면 지도 (4.1)와 고른 화면의 상세 (4.3.1) */
export function MapView({ runId }: { runId: number }) {
  const { screen, change } = useViewParams();
  const screens = useScreens(runId);
  const roleId = useRole(runId, screens.data?.[0]?.views ?? []);
  const [width, setWidth] = useState(PANEL_WIDTH);
  /** 이름을 입력하고 있는 화면 번호 */
  const [naming, setNaming] = useState<number | null>(null);

  if (screens.isPending) return <Loading rows={6} />;
  if (screens.isError) return <Failed message="화면 지도를 불러오지 못했습니다." error={screens.error} onRetry={() => screens.refetch()} />;
  if (!screens.data.length) return <Empty icon="map" title="찾은 화면이 없습니다." note="대상 URL과 계정을 확인하고 다시 실행하세요." />;

  const picked = screen === CLOSED ? undefined : pickScreen(screens.data, Number(screen));

  const select = (id: number, isNaming = false) => {
    setNaming(isNaming ? id : null);
    change({ screen: id });
  };

  return (
    // 지도가 탭 아래를 가득 채우게 함. 211px은 경로 줄, 프로젝트 상단, 역할로 보기의 높이
    <div className="-m-6 flex h-[calc(100vh-211px)] min-h-[500px]">
      <ScreenMap
        screens={screens.data}
        roleId={roleId}
        selectedId={picked?.screenId ?? null}
        onSelect={(id) => select(id)}
        onRename={(id) => select(id, true)}
      />
      {picked && (
        <>
          <PanelDivider width={width} onChange={setWidth} />
          {/* key: 화면을 바꾸면 펼친 줄과 스크롤을 처음으로 되돌림 */}
          <ScreenPanel
            key={picked.screenId}
            runId={runId}
            screen={picked}
            roleId={roleId}
            width={panelWidth(width)}
            isNaming={naming === picked.screenId}
            onNaming={(isNaming) => setNaming(isNaming ? picked.screenId : null)}
            onClose={() => change({ screen: CLOSED })}
          />
        </>
      )}
    </div>
  );
}

/** 고른 화면. 고른 적이 없거나 없는 번호면 지도의 첫 번째 화면 */
function pickScreen(screens: ScreenSummary[], id: number) {
  const first = layoutScreens(screens).find((p) => p.screenId !== null)?.screenId;
  return screens.find((s) => s.screenId === id) ?? screens.find((s) => s.screenId === first);
}
