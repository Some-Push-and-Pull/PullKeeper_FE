import type { ReactNode } from 'react';
import { useScreenDetail, type ScreenSummary } from './viewApi';
import { entryUrls, screenNotice } from './viewText';

/** 막힌 주소가 많을 때 보여 줄 수 */
const MAX = 5;

/** 화면 상세의 진입 결과 (4.2.2). 막히거나 모르는 이유, 넘어간 주소, 막힌 주소를 표시 */
export function ScreenEntry({ screen, roleId }: { screen: ScreenSummary; roleId: number }) {
  const { data } = useScreenDetail(screen.screenId);
  const notice = screenNotice(screen, roleId);
  const { redirectTo, blocked } = data ? entryUrls(data, roleId) : { redirectTo: null, blocked: [] };
  const rest = blocked.length - MAX;

  return (
    <>
      {notice && <p className="rounded-md bg-warning-soft px-3 py-2.5 text-note text-warning inset-ring inset-ring-warning-line">{notice}</p>}
      {(redirectTo || !!blocked.length) && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-note">
          {redirectTo && <Row label="넘어간 주소">{redirectTo}</Row>}
          {!!blocked.length && (
            <Row label="막힌 주소">
              {blocked.slice(0, MAX).join(', ')}
              {rest > 0 && ` 외 ${rest}개`}
            </Row>
          )}
        </dl>
      )}
    </>
  );
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <>
    <dt className="text-muted">{label}</dt>
    <dd className="font-mono break-all">{children}</dd>
  </>
);
