import { Empty, Failed, Loading } from '../../components/States';
import { ScreenMap } from './ScreenMap';
import { useRole } from './useRole';
import { useViewParams } from './useViewParams';
import { useScreens } from './viewApi';

/** 화면 지도 (4.1) */
export function MapView({ runId }: { runId: number }) {
  const { screen, change } = useViewParams();
  const screens = useScreens(runId);
  const roleId = useRole(runId, screens.data?.[0]?.views ?? []);

  if (screens.isPending) return <Loading rows={6} />;
  if (screens.isError) return <Failed message="화면 지도를 불러오지 못했습니다." error={screens.error} onRetry={() => screens.refetch()} />;
  if (!screens.data.length) return <Empty icon="map" title="찾은 화면이 없습니다." note="대상 URL과 계정을 확인하고 다시 실행하세요." />;

  return (
    // 지도가 탭 아래를 가득 채우게 함. 211px은 경로 줄, 프로젝트 상단, 역할로 보기의 높이
    <div className="-m-6 flex h-[calc(100vh-211px)] min-h-[500px]">
      <ScreenMap
        screens={screens.data}
        roleId={roleId}
        selectedId={screen ? Number(screen) : null}
        onSelect={(id) => change({ screen: id })}
      />
    </div>
  );
}
