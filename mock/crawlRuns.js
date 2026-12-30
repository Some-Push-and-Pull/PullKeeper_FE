import { findProject } from './projects.js';

/** 가짜 서버의 구조 파악 실행. 새로 시작한 실행은 대기에 머물고, 서버를 끄면 사라짐 */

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

// 프로젝트 번호마다 최근 실행이 맨 앞
const runs = new Map([
  [
    1,
    [
      run(12, 'DONE', '2026-12-28T10:00:00', '2026-12-28T10:20:55', { screenTotal: 14, endpointTotal: 36 }),
      run(11, 'FAILED', '2026-12-28T09:10:00', '2026-12-28T09:13:02', { mode: 'SAFE', errorMessage: '수집 엔진이 중간에 멈췄습니다.' }),
      run(10, 'DONE', '2026-12-27T21:10:00', '2026-12-27T21:31:12', { screenTotal: 14, endpointTotal: 35 }),
    ],
  ],
]);
let lastId = 12;

const fail = (status, code, message) => ({ status, error: { code, message } });

/** 확인하는 순서와 문구는 서버(CrawlRunService)와 같음 */
function start(project, { mode, confirmedTargetUrl }) {
  if (!['SAFE', 'FULL'].includes(mode)) return fail(400, 'INVALID_MODE', '실행 모드를 골라 주세요.');
  if (confirmedTargetUrl?.trim().replace(/\/+$/, '') !== project.targetBaseUrl) return fail(400, 'TARGET_NOT_CONFIRMED', '대상 주소를 다시 확인해 주세요.');
  // 이 오류 화면을 볼 수 있게 blocked로 시작하는 호스트만 막음
  if (new URL(project.targetBaseUrl).hostname.startsWith('blocked')) return fail(400, 'TARGET_NOT_RUNNABLE', '실행이 허용되지 않은 웹입니다.');
  const mine = runs.get(project.projectId) ?? [];
  if (mine.some((r) => ['QUEUED', 'RUNNING'].includes(r.status))) return fail(409, 'RUN_ALREADY_ACTIVE', '이미 진행 중인 구조 파악이 있습니다.');

  lastId += 1;
  // 한국 시각을 서버와 같은 모양으로 만듦
  const createdAt = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 19);
  runs.set(project.projectId, [run(lastId, 'QUEUED', null, null, { mode, createdAt, requestedBy: project.owner }), ...mine]);
  project.latestRun = { crawlRunId: lastId, status: 'QUEUED', createdAt };
  return project.latestRun;
}

/** /projects/{projectId}/crawl-runs 와 /projects/{projectId}/roles 주소의 응답 */
export function crawlRoute(method, pathname, body, me) {
  const [, id, name] = /^\/projects\/(\d+)\/([\w-]+)$/.exec(pathname);
  const project = findProject(me, Number(id));
  if (!project) return fail(404, 'PROJECT_NOT_FOUND', '프로젝트를 찾을 수 없습니다.');
  if (name === 'roles') {
    const roles = [...project.roles, '비로그인'].map((displayName, i) => ({ roleId: i + 1, displayName }));
    return { roles: roles.map((r, i) => ({ ...r, rankLevel: i < project.roles.length ? i + 1 : null, isAnonymous: i === project.roles.length, accounts: [] })) };
  }
  return method === 'POST' ? start(project, body) : { runs: runs.get(project.projectId) ?? [] };
}
