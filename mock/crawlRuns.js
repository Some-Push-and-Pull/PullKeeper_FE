import { findProject, saveRoles } from './projects.js';

/** 가짜 서버의 구조 파악 실행. 새로 시작한 실행은 한 번에 하나씩 약 40초 동안 대기, 진행 중, 완료로 바뀌고, 서버를 끄면 사라짐 */

const run = (crawlRunId, status, startedAt, finishedAt, rest) => ({
  crawlRunId,
  status,
  mode: 'FULL',
  createdAt: startedAt,
  startedAt,
  finishedAt,
  requestedBy: 'tester01',
  errorMessage: null,
  screenTotal: null,
  endpointTotal: null,
  ...rest,
});

// 막은 주소. 처음부터 있는 12번 실행과 새로 시작한 실행이 함께 씀
const BLOCKED_HOSTS = [
  { host: 'chat.example.com', count: 2 },
  { host: 'analytics.example.com', count: 1 },
];

// 프로젝트 번호마다 최근 실행이 맨 앞
const runs = new Map([
  [
    1,
    [
      run(12, 'DONE', '2026-12-28T10:00:00', '2026-12-28T10:20:55', { screenTotal: 14, endpointTotal: 37, blockedHosts: BLOCKED_HOSTS }),
      run(11, 'FAILED', '2026-12-28T09:10:00', '2026-12-28T09:13:02', { mode: 'SAFE', errorMessage: '수집 엔진이 중간에 멈췄습니다.' }),
      run(10, 'DONE', '2026-12-27T21:10:00', '2026-12-27T21:31:12', { screenTotal: 14, endpointTotal: 35 }),
    ],
  ],
]);
let lastId = 12;
// 끝나지 않은 실행을 시작한 순서로 둠. 서버처럼 모든 프로젝트가 한 줄에 서고 맨 앞의 하나만 진행함
const queue = [];

const PHASES = ['fingerprint', 'discover', 'crawl', 'crawl', 'disposable', 'normalize', 'replay', 'destructive', 'report'];
const QUEUED_MS = 4000;
const READY_MS = 8000;
const PHASE_MS = 4000;

/** 한국 시각을 서버와 같은 모양으로 만듦 */
const koreanTime = (ms) => new Date(ms + 9 * 60 * 60 * 1000).toISOString().slice(0, 19);

/** 차례가 온 뒤 지난 시간만큼 실행을 진행시킴. fail로 시작하는 호스트는 세 번째 단계에서 실패함. refail은 다시 탐색할 때만 실패함 */
function advance({ project, item, turnAt }) {
  const passed = Date.now() - turnAt;
  if (passed < QUEUED_MS) return;
  const startedMs = turnAt + QUEUED_MS;
  item.status = 'RUNNING';
  item.startedAt = koreanTime(startedMs);
  if (passed < READY_MS) return;

  const phases = PHASES.filter((p) => item.mode === 'FULL' || !['disposable', 'destructive'].includes(p));
  const step = Math.floor((passed - READY_MS) / PHASE_MS);
  const crawled = Math.max(0, step - 1);
  const { hostname } = new URL(project.targetBaseUrl);
  const failed = step > 2 && (hostname.startsWith('fail') || (hostname.startsWith('refail') && project.currentCrawlRunId !== null));
  item.progress = {
    phase: phases[Math.min(step, phases.length - 1)],
    elapsedSec: Math.floor((Date.now() - startedMs) / 1000),
    roles: [...project.roles, '비로그인'].map((_, i) => {
      const anonymous = i === project.roles.length;
      const state = crawled === 0 ? 'WAITING' : crawled > 2 || anonymous ? 'DONE' : 'RUNNING';
      return { roleId: i + 1, state, screenCount: anonymous ? Math.min(crawled, 1) * 2 : Math.min(crawled, 3) * (5 - i) };
    }),
  };
  if (crawled > 0) item.blockedHosts = BLOCKED_HOSTS;
  if (failed) {
    Object.assign(item, { status: 'FAILED', errorMessage: '엔진이 오류로 끝났습니다. 결과 폴더의 engine.log를 확인하세요.', finishedAt: koreanTime(Date.now()) });
  } else if (step >= phases.length) {
    Object.assign(item, { status: 'DONE', finishedAt: koreanTime(Date.now()), screenTotal: 14, endpointTotal: 37 });
    project.currentCrawlRunId = item.crawlRunId;
  }
}

/** 맨 앞의 실행을 진행시키고, 끝났으면 다음 실행에 차례를 넘김 */
function advanceQueue() {
  if (!queue.length) return;
  advance(queue[0]);
  const { project, item } = queue[0];
  project.latestRun.status = item.status;
  if (!['DONE', 'FAILED'].includes(item.status)) return;
  queue.shift();
  if (queue.length) queue[0].turnAt = Date.now();
}

/** 서버처럼 앞에서 기다리는 실행만 셈. 진행 중인 실행은 세지 않음 */
const queuePosition = (item) => queue.filter((q) => q.item.status === 'QUEUED' && q.item.crawlRunId < item.crawlRunId).length;

/** 프로젝트의 실행 기록. 부를 때마다 대기열을 진행시킴 */
function runsOf(project) {
  advanceQueue();
  return runs.get(project.projectId) ?? [];
}

const fail = (status, code, message) => ({ status, error: { code, message } });

/** 확인하는 순서와 문구는 서버(CrawlRunService)와 같음 */
function start(project, { mode, confirmedTargetUrl }) {
  if (!['SAFE', 'FULL'].includes(mode)) return fail(400, 'INVALID_MODE', '실행 모드를 골라 주세요.');
  if (confirmedTargetUrl?.trim().replace(/\/+$/, '') !== project.targetBaseUrl) return fail(400, 'TARGET_NOT_CONFIRMED', '대상 주소를 다시 확인해 주세요.');
  // 이 오류 화면을 볼 수 있게 blocked로 시작하는 호스트만 막음
  if (new URL(project.targetBaseUrl).hostname.startsWith('blocked')) return fail(400, 'TARGET_NOT_RUNNABLE', '실행이 허용되지 않은 웹입니다.');
  const mine = runsOf(project);
  if (mine.some((r) => ['QUEUED', 'RUNNING'].includes(r.status))) return fail(409, 'RUN_ALREADY_ACTIVE', '이미 진행 중인 구조 파악이 있습니다.');

  lastId += 1;
  const turnAt = Date.now();
  const createdAt = koreanTime(turnAt);
  const item = run(lastId, 'QUEUED', null, null, { mode, createdAt, requestedBy: project.owner });
  runs.set(project.projectId, [item, ...mine]);
  queue.push({ project, item, turnAt });
  project.latestRun = { crawlRunId: lastId, status: 'QUEUED', createdAt };
  return project.latestRun;
}

/** /projects/{projectId}/crawl-runs 와 /projects/{projectId}/roles 주소의 응답 */
export function crawlRoute(method, pathname, body, me) {
  const [, id, name] = /^\/projects\/(\d+)\/([\w-]+)$/.exec(pathname);
  const project = findProject(me, Number(id));
  if (!project) return fail(404, 'PROJECT_NOT_FOUND', '프로젝트를 찾을 수 없습니다.');
  if (name === 'roles') {
    if (method === 'PUT') return saveRoles(project, body);
    const roles = [...project.roles, { displayName: '비로그인', accounts: [] }];
    return {
      roles: roles.map(({ displayName, accounts }, i) => {
        const isAnonymous = i === project.roles.length;
        return {
          roleId: i + 1,
          rankLevel: isAnonymous ? null : i + 1,
          displayName,
          isAnonymous,
          accounts: accounts.map((account, a) => ({ accountId: (i + 1) * 10 + a, ...account, groupName: null })),
        };
      }),
    };
  }
  return method === 'POST' ? start(project, body) : { runs: runsOf(project).map(({ progress, blockedHosts, ...item }) => item) };
}

const api = (method, pathTemplate) => ({ method, host: 'pushme.lab', pathTemplate });

/**
 * 바로 앞에 성공한 실행과 달라진 것 (VIEW-013). 지도의 데이터가 하나라 달라진 것은 예시로 답함.
 * 처음 다시 탐색하면 하나씩 바뀌고, 그 뒤로는 달라진 것이 없음
 */
function diffOf(run, projectRuns) {
  const base = projectRuns.find((r) => r.status === 'DONE' && r.crawlRunId < run.crawlRunId);
  const diff = {
    baseRunId: base?.crawlRunId ?? null,
    isTargetChanged: false,
    isModeChanged: !!base && base.mode !== run.mode,
    addedScreens: [],
    removedScreens: [],
    addedEndpoints: [],
    removedEndpoints: [],
  };
  if (!base) return diff;
  const isFirst = !projectRuns.some((r) => r.status === 'DONE' && r.crawlRunId < base.crawlRunId);
  // 12번은 API가 35개에서 37개로 늘어난 실행
  if (run.crawlRunId === 12) return { ...diff, addedEndpoints: [api('GET', '/api/polls'), api('POST', '/api/polls/{pollId}/votes')] };
  if (base.crawlRunId === 12 || isFirst) {
    return { ...diff, addedEndpoints: [api('GET', '/api/documents/{id}/zip')], removedEndpoints: [api('GET', '/api/documents/export')] };
  }
  return diff;
}

export function diffRoute(runId, me) {
  for (const projectId of runs.keys()) {
    const project = findProject(me, projectId);
    const projectRuns = project ? runsOf(project) : [];
    const item = projectRuns.find((r) => r.crawlRunId === runId);
    if (item) return item.status === 'DONE' ? diffOf(item, projectRuns) : fail(409, 'RUN_NOT_DONE', '아직 끝나지 않은 실행입니다.');
  }
  return fail(404, 'RUN_NOT_FOUND', '실행을 찾을 수 없습니다.');
}

/** 실행 하나의 상태와 진행 상황 (CRAWL-003) */
export function crawlRunRoute(runId, me) {
  for (const projectId of runs.keys()) {
    const project = findProject(me, projectId);
    const item = project && runsOf(project).find((r) => r.crawlRunId === runId);
    if (item) {
      const { requestedBy, screenTotal, endpointTotal, progress = null, blockedHosts = [], ...detail } = item;
      return { ...detail, projectId, queuePosition: item.status === 'QUEUED' ? queuePosition(item) : null, progress, blockedHosts };
    }
  }
  return fail(404, 'RUN_NOT_FOUND', '실행을 찾을 수 없습니다.');
}