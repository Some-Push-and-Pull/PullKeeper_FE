import { Method, Tag } from '../../components/Badge';
import { Empty, Failed, Loading } from '../../components/States';
import { Table } from '../../components/Table';
import { useSummary, type Endpoint } from './viewApi';
import { AccessTag } from './ViewTag';
import { accessOf, callState } from './viewText';

/** 모든 역할의 판정을 한 번에 비교하는 권한 표 (4.2.3). API가 줄, 역할이 칸 */
export function AccessTable({ runId, endpoints }: { runId: number; endpoints: Endpoint[] }) {
  const summary = useSummary(runId);

  if (summary.isPending) return <Loading rows={6} />;
  if (summary.isError) {
    return <Failed message="역할 정보를 불러오지 못했습니다." error={summary.error} onRetry={() => summary.refetch()} />;
  }
  if (!endpoints.length) return <Empty title="찾은 API가 없습니다." />;

  // 서버가 직급이 높은 순서로 줌. 비로그인은 맨 뒤
  const { roles } = summary.data;
  const head = [
    { label: '메서드', width: '7%' },
    { label: '주소', width: '37%' },
    ...roles.map((r) => ({ label: r.displayName, width: `${56 / roles.length}%` })),
  ];

  return (
    <>
      <p className="text-note">API {endpoints.length}개, 역할 {roles.length}개</p>
      {/* 351px은 표 위의 모든 줄과 아래 여백의 높이. 화면이 낮아도 몇 줄은 보이게 함 */}
      <Table head={head} minWidth={340 + roles.length * 155} dense maxHeight="max(320px, calc(100vh - 351px))">
        {endpoints.map((e) => (
          <tr key={e.endpointId}>
            <td><Method>{e.method}</Method></td>
            <th scope="row"><span className="font-mono text-note font-normal break-all">{e.pathTemplate}</span></th>
            {roles.map((r) => {
              const access = accessOf(e, r.roleId);
              return <td key={r.roleId}>{callState(access) === 'open' ? <Tag tone="success">허용</Tag> : <AccessTag access={access} />}</td>;
            })}
          </tr>
        ))}
      </Table>
    </>
  );
}
