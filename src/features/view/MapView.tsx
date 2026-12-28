import { Empty, Failed, Loading } from '../../components/States';
import { ScreenMap } from './ScreenMap';
import { useViewParams } from './useViewParams';
import { useScreens } from './viewApi';

/** 화면 지도 (4.1) */
export function MapView({ runId }: { runId: number }) {
  const { screen, change } = useViewParams();
  const screens = useScreens(runId);

  if (screens.isPending) return <Loading rows={6} />;
  if (screens.isError) return <Failed message="화면 지도를 불러오지 못했습니다." error={screens.error} onRetry={() => screens.refetch()} />;
  if (!screens.data.length) return <Empty icon="map" title="찾은 화면이 없습니다." note="대상 URL과 계정을 확인하고 다시 실행하세요." />;

  return (
    // 지도가 탭 아래를 가득 채우게 함. 151px은 경로 줄과 프로젝트 상단의 높이
    <div className="-m-6 flex h-[calc(100vh-151px)] min-h-[560px]">
      <ScreenMap
        screens={screens.data}
        // TODO: "역할로 보기"에서 고른 역할로 바꾸기 (T30). 지금은 첫 번째 역할
        roleId={screens.data[0].views[0]?.roleId ?? 0}
        selectedId={screen ? Number(screen) : null}
        onSelect={(id) => change({ screen: id })}
      />
    </div>
  );
}
