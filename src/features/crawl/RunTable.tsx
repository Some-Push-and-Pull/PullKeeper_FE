import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { Table } from '../../components/Table';
import { MODE_LABEL } from '../project/projectApi';
import { RunBadge } from '../project/RunBadge';
import type { CrawlRun } from './crawlApi';
import { duration, toMinute } from './runText';

const HEAD = [
  { label: '실행 번호', width: '10%' },
  { label: '상태', width: '12%' },
  { label: '실행 모드', width: '16%' },
  { label: '시작한 시각', width: '18%' },
  { label: '걸린 시간', width: '14%' },
  { label: '화면', width: '8%' },
  { label: 'API', width: '8%' },
  { label: '결과', width: '14%', hidden: true },
];

const ACTION = 'font-semibold text-brand hover:underline';

/** 실행 기록 표 (2.4.1). 화면 수와 API 수는 완료된 실행에만 있음 */
export function RunTable({ runs, currentRunId }: { runs: CrawlRun[]; currentRunId: number | null }) {
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <Table head={HEAD} minWidth={820} inset>
      {runs.map((run) => {
        const open = run.crawlRunId === openId;
        return (
          <Fragment key={run.crawlRunId}>
            <tr>
              <th scope="row">{run.crawlRunId}</th>
              <td><RunBadge status={run.status} /></td>
              <td>{MODE_LABEL[run.mode]}</td>
              <td>{run.startedAt && toMinute(run.startedAt)}</td>
              <td>{run.startedAt && run.finishedAt && duration(run.startedAt, run.finishedAt)}</td>
              <td>{run.screenTotal}</td>
              <td>{run.endpointTotal}</td>
              <td>
                {/* 화면 지도는 마지막으로 성공한 실행만 보여 주므로 그 줄에만 둠 */}
                {run.crawlRunId === currentRunId && <Link to="../map" className={ACTION}>화면 지도 보기</Link>}
                {run.status === 'FAILED' && (
                  <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? null : run.crawlRunId)} className={ACTION}>실패 이유</button>
                )}
              </td>
            </tr>
            {open && (
              <tr data-detail>
                <td colSpan={HEAD.length} className="bg-danger-soft break-all">{run.errorMessage ?? '남은 이유가 없습니다.'}</td>
              </tr>
            )}
          </Fragment>
        );
      })}
    </Table>
  );
}
