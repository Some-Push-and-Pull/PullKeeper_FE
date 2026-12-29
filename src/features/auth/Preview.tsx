import { useState, type ReactNode } from 'react';

/** 로그인 화면 왼쪽의 예시. 보여 주기만 하는 고정된 값이라 서버를 부르지 않음 */

const CRAWL = {
  title: '구조 파악과 API 시각화',
  desc: '대상 웹을 역할별로 둘러보고, 찾은 화면과 API를 지도로 보여 줍니다.',
  steps: ['대상 URL과 역할별 테스트 계정 등록', '안전 모드나 전체 실행 모드 고르기', '역할별로 화면 둘러보기', '화면 이동 지도와 API 목록 확인', '진단할 API를 수동 진단에 담기'],
  config: [['대상 URL', 'https://pushme.lab'], ['실행 모드', '전체 실행 모드'], ['제외 범위', '/logout'], ['역할', '관리자, 팀장, 사원, 비로그인']],
  result: [['찾은 화면', '14개'], ['찾은 API', '36개'], ['막은 요청', '3번'], ['걸린 시간', '20분 55초']],
};

const MANUAL = {
  title: '수동 진단',
  desc: '담은 API의 요청을 고쳐서 보내고, 원래 응답과 비교해 판정합니다.',
  steps: ['API 시각화에서 담은 API 고르기', '주소, 헤더, 본문 고치기', '보낼 계정을 골라 보내기', '원래 응답과 다른 줄 확인', '취약, 양호, 보류로 판정하고 증적에 담기'],
  config: [['담은 API', '7개'], ['보낼 계정', '사원'], ['점검 항목', '4-3 접근제어 우회 가능성 확인'], ['제외 범위', '/logout은 보내지 않음']],
  result: [['보낸 요청', '5번'], ['판정', '1 / 7'], ['보는 중', '2개'], ['아직 안 보냄', '4개']],
};

const API_TOTAL = 36;
const ROLES: [string, number][] = [['관리자', 34], ['팀장', 31], ['사원', 30], ['비로그인', 2]];
const RUNS = [['12번', '완료', '2026-12-28 10:00', '화면 14, API 36'], ['11번', '완료', '2026-12-27 21:10', '화면 14, API 35']];
const SENT = [
  { no: 5, path: '/api/board/comments/888', status: 200, diff: '본문 1줄' },
  { no: 4, path: '/api/board/comments/99999', status: 404, diff: '상태 200 → 404' },
  { no: 3, path: '/api/board/comments/902', status: 200, diff: '같음' },
];

export function Preview() {
  const [manual, setManual] = useState(false);
  const now = manual ? MANUAL : CRAWL;
  const label = (on: boolean) => `relative flex items-center justify-center ${on ? 'font-semibold text-on-brand' : 'text-muted'}`;

  return (
    <>
      <aside className="max-w-full flex-[1_1_270px] border-r border-line bg-surface px-6 py-7">
        <h2 className="text-base leading-6 font-semibold">미리보기</h2>
        <p className="mt-1.5 text-note text-muted">토글을 밀어서 PullKeeper의 두 가지 일을 오른쪽에서 확인하세요.</p>
        <button
          type="button"
          role="switch"
          aria-checked={manual}
          aria-label="구조 파악과 수동 진단 전환"
          onClick={() => setManual(!manual)}
          className="relative mt-[18px] grid h-11 w-full grid-cols-2 rounded-full border border-line bg-soft p-[3px]"
        >
          <span aria-hidden className={`absolute inset-y-[3px] w-[calc(50%-3px)] rounded-full bg-brand transition-[left] duration-200 motion-reduce:transition-none ${manual ? 'left-1/2' : 'left-[3px]'}`} />
          <span className={label(!manual)}>구조 파악</span>
          <span className={label(manual)}>수동 진단</span>
        </button>
        <div className="mt-6 border-t border-line pt-[22px]">
          <h3 className="text-base leading-6 font-semibold">{now.title}</h3>
          <p className="mt-1.5 text-note text-muted">{now.desc}</p>
          <ol className="mt-[18px] flex flex-col gap-[13px] text-note">
            {now.steps.map((step, i) => (
              <li key={step} className="flex gap-2.5">
                <span aria-hidden className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{i + 1}</span>
                <span className="pt-px">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <section aria-label="예시 화면" className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5 p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base leading-6 font-semibold">{now.title}</h2>
          <span className="rounded bg-chip px-[9px] py-0.5 text-xs leading-5">예시 화면</span>
        </div>
        {manual ? <SentRequests /> : <RoleBars />}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
          <Card title="구성"><Pairs items={now.config} /></Card>
          <Card title="결과"><Pairs items={now.result} /></Card>
        </div>
        {manual ? (
          <Card title="원본에서 바꾼 곳">
            <p className="text-note leading-[26px]">id 902 → 888</p>
            <p className="text-note leading-[26px]">응답 본문 1줄이 원래 응답과 다릅니다</p>
          </Card>
        ) : (
          <Card title="실행 기록">
            {RUNS.map(([no, status, time, found]) => (
              <p key={no} className="flex flex-wrap text-note leading-[26px]">
                <span className="min-w-[43px] pr-3">{no}</span>
                <span className="min-w-12 pr-3">{status}</span>
                <span className="min-w-[150px] pr-3">{time}</span>
                <span className="pr-3">{found}</span>
              </p>
            ))}
          </Card>
        )}
      </section>
    </>
  );
}

function Card({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface px-5 pt-[17px] pb-3">
      <div className="mb-[5px] flex items-baseline justify-between gap-3">
        <h3 className="leading-6 font-semibold">{title}</h3>
        {note && <span className="text-note text-muted">{note}</span>}
      </div>
      {children}
    </div>
  );
}

function Pairs({ items }: { items: string[][] }) {
  return (
    <dl className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-[5.5px] pt-[5px] pb-1 text-note leading-[22px]">
      {items.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted">{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function RoleBars() {
  return (
    <Card title="역할별로 쓸 수 있는 API" note={`화면 14개, API ${API_TOTAL}개`}>
      {ROLES.map(([role, count]) => (
        <div key={role} className="grid min-h-[31px] grid-cols-[62px_minmax(0,1fr)_56px] items-center gap-3 text-note">
          <span>{role}</span>
          <span aria-hidden className="h-1.5 overflow-hidden rounded-[3px] bg-track">
            <span className="block h-full rounded-[3px] bg-brand" style={{ width: `${(count / API_TOTAL) * 100}%` }} />
          </span>
          <span className="text-right">{count} / {API_TOTAL}</span>
        </div>
      ))}
    </Card>
  );
}

function SentRequests() {
  return (
    <Card title="보낸 요청" note={<><strong className="font-mono font-semibold text-purple">PATCH</strong> <span className="font-mono">/api/board/comments/{'{id}'}</span></>}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-note [&_td]:border-b [&_td]:border-line [&_td]:px-2.5 [&_td]:py-[9px] [&_th]:border-b [&_th]:border-line [&_th]:bg-soft [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-xs [&_th]:font-medium [&_th]:whitespace-nowrap [&_th]:text-muted">
          <thead>
            <tr><th>번호</th><th>주소</th><th>계정</th><th>상태</th><th>원래 응답과 비교</th></tr>
          </thead>
          <tbody>
            {SENT.map(({ no, path, status, diff }) => (
              <tr key={no}>
                <td>{no}</td>
                <td className="font-mono text-xs">{path}</td>
                <td>사원</td>
                <td className={`font-mono text-xs ${status === 200 ? 'text-success' : 'text-danger'}`}>{status}</td>
                <td>{diff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
