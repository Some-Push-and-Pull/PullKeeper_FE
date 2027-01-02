import { captureImage, hasCapture } from './captures.js';
import { crawlRoute, crawlRunRoute, diffRoute } from './crawlRuns.js';
import { endpointComparisons, endpointDetail } from './endpointDetail.js';
import { readFileSync } from 'node:fs';
import { json } from 'node:stream/consumers';
import { authRoute, currentMember } from './auth.js';
import { projectRoute } from './projects.js';
import { xlsx } from './xlsx.js';

/** 개발용 가짜 서버. `npm run dev:mock`에서만 동작하고 빌드에는 미포함. 응답 모양은 개발 명세서 v8.3과 동일 */

const { screens, endpoints } = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));

const HOST = 'pushme.lab';
const ROLES = [
  { roleId: 1, displayName: '관리자', level: 3 },
  { roleId: 2, displayName: '팀장', level: 2 },
  { roleId: 3, displayName: '사원', level: 1 },
  { roleId: 4, displayName: '비로그인', level: 0 },
];

const METHOD_ORDER = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** 고정 조각이 변수보다 앞에 오는 정렬 키. 예: /documents/{id} → documents/~id */
const sortKey = (path) => path.slice(1).replace(/\{(\w+)\}/g, '~$1');

function access(endpoint, role) {
  const base = { roleId: role.roleId, unknownReason: null, suspicion: 'NONE' };
  if (role.level < endpoint.level) return { ...base, result: role.level === 0 ? 'UNAUTHORIZED' : 'FORBIDDEN' };
  if (endpoint.blocked || endpoint.addressOnly) return { ...base, result: 'UNKNOWN', unknownReason: 'NOT_SENT' };
  return { ...base, result: 'ALLOWED' };
}

const allowed = (role, list = endpoints) => list.filter((e) => access(e, role).result === 'ALLOWED').length;

function screenAccess(screen, role) {
  if (role.level < screen.level) return role.level === 0 ? 'LOGIN_REDIRECT' : 'DENIED';
  return screen.path === '/share/{token}' ? 'UNKNOWN' : 'ENTERED';
}

/** 4.2.2의 표시를 확인하려고 넣은 예시. 사원(3)으로 볼 때만 나옴 */
const ESTIMATED = '/ops/content';
const ALL_FAILED = '/polls';
const BLOCKED = { '/documents/{documentId}': ['/documents/38', '/documents/51'] };

/** 화면 상세에만 있는 값 (VIEW-004) */
function entry(screen, { roleId, access }) {
  const blocked = roleId === 3 ? BLOCKED[screen.path] : null;
  return {
    rawUrl: null,
    redirectTo: access === 'LOGIN_REDIRECT' ? '/login' : null,
    blockedUrls: blocked ?? (access === 'DENIED' || access === 'LOGIN_REDIRECT' ? [screen.path] : []),
    capturedAt: null,
  };
}

const views = (screen) =>
  ROLES.map((r) => ({
    roleId: r.roleId,
    access: screenAccess(screen, r),
    isEstimated: r.roleId === 3 && screen.path === ESTIMATED,
    unknownReason: screenAccess(screen, r) === 'UNKNOWN' ? '시간 초과로 화면 사진을 찍지 못했습니다.' : null,
    allowedEndpoints: allowed(r, endpoints.filter((e) => screen.endpointIds.includes(e.endpointId))),
    allRequestsFailed: r.roleId === 3 && screen.path === ALL_FAILED,
    hasCapture: hasCapture(screen, r.roleId, screenAccess(screen, r)),
  }));

const screenList = () => ({
  screens: screens.map((s) => ({
    screenId: s.screenId,
    routeTemplate: s.path,
    name: labels.get(s.path) ?? null,
    segmentCount: s.segmentCount,
    sortKey: sortKey(s.path),
    endpointTotal: s.endpointIds.length,
    views: views(s),
  })),
});

/** 화면 이동 (VIEW-003). 번호는 data.json의 화면. 서로 오가는 이동, 메뉴 이동, 튕긴 이동을 모두 넣음 */
const edge = (fromScreenId, toScreenId, rest = {}) => ({ fromScreenId, toScreenId, roleIds: [1, 2, 3], viaGlobalMenu: false, isRedirect: false, ...rest });
const edgeList = () => ({
  edges: [
    edge(101, 108),
    edge(107, 114),
    edge(114, 107),
    edge(105, 111),
    edge(111, 105),
    edge(108, 113),
    edge(101, 109, { roleIds: [1] }),
    edge(110, 112, { roleIds: [1] }),
    // 아래는 선이 보이면 안 되는 이동
    ...[102, 104, 105, 106, 107].map((id) => edge(101, id, { viaGlobalMenu: true })),
    edge(102, 103, { roleIds: [4], isRedirect: true }),
  ],
});

/** 붙인 화면 이름. 가짜 서버를 끄면 지워짐 */
const labels = new Map();

/** 화면 이름 붙이기와 지우기 (VIEW-006) */
function saveLabel({ routeTemplate, name }) {
  const next = name?.trim();
  if (next?.length > 40) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'name: 40자까지 쓸 수 있습니다.' } };
  if (!next) labels.delete(routeTemplate);
  else if ([...labels].some(([route, used]) => route !== routeTemplate && used === next)) {
    return { status: 409, error: { code: 'SCREEN_LABEL_DUPLICATED', message: '이미 쓰고 있는 이름입니다.' } };
  } else labels.set(routeTemplate, next);
  return { routeTemplate, name: next || null };
}

/** 상단 요약과 역할별 호출 가능 API 수 (VIEW-001) */
const summary = () => ({
  defaultRoleId: ROLES[0].roleId,
  screenTotal: screens.length,
  endpointTotal: endpoints.length,
  sources: [...new Set(endpoints.flatMap((e) => e.sources))],
  roles: ROLES.map((r) => ({
    roleId: r.roleId,
    displayName: r.displayName,
    enteredScreens: screens.filter((s) => screenAccess(s, r) === 'ENTERED').length,
    allowedEndpoints: allowed(r),
    loginFailed: false,
  })),
});

const screenDetail = (s) => ({
  screenId: s.screenId,
  routeTemplate: s.path,
  name: labels.get(s.path) ?? null,
  views: views(s).map((v) => ({ ...v, ...entry(s, v) })),
  endpoints: s.endpointIds
    .map((id) => endpoints.find((e) => e.endpointId === id))
    .map(({ endpointId, isCommon = false, triggers }) => ({
      endpointId,
      isCommon,
      triggers,
      // 서버도 요소 이름은 빈 배열로 줌
      elementTexts: [],
      elementKinds: [],
    })),
});

const endpointList = () => ({
  endpoints: endpoints.map((e) => ({
    endpointId: e.endpointId,
    method: e.method,
    host: HOST,
    pathTemplate: e.path,
    folderPath: `/${e.path.split('/')[2]}`,
    sortKey: `${sortKey(e.path.replace('/api', ''))}#${METHOD_ORDER.indexOf(e.method) + 1}`,
    isCommon: !!e.isCommon,
    recordState: e.addressOnly ? 'ADDRESS_ONLY' : e.blocked ? 'REQUEST_ONLY' : 'FULL',
    sources: e.sources,
    paramNames: e.paramNames,
    screenIds: screens.filter((s) => s.endpointIds.includes(e.endpointId)).map((s) => s.screenId),
    access: ROLES.map((r) => access(e, r)),
  })),
});

/** Postman 파일 (VIEW-012). 폴더와 예시 응답 없이 모든 API의 메서드와 주소만 넣음 */
const postmanFile = () => ({
  name: 'PushMe 진단_Postman_20261228_1000.json',
  type: 'application/json',
  content: JSON.stringify({
    info: { name: 'PushMe 진단', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
    item: endpoints.map((e) => ({ name: `${e.method} ${e.path}`, request: { method: e.method, url: `{{baseUrl}}${e.path.replace(/\{(\w+)\}/g, ':$1')}` } })),
    variable: [{ key: 'baseUrl', value: `https://${HOST}` }],
  }),
});

const ACCESS_TEXT = { ALLOWED: '가능', UNAUTHORIZED: '불가 (401)', FORBIDDEN: '불가 (403)', UNKNOWN: '확인 필요 (보내지 않음)' };
const SOURCE_TEXT = { BROWSER: '화면', PROBE: '탐침', API_DOC: '공개 문서', MANUAL: '수동 기록', KATANA: 'katana' };

/** 붙인 이름이 있으면 "문서 목록 (/documents)" */
function screenText(screenId) {
  const { path } = screens.find((s) => s.screenId === screenId);
  return labels.has(path) ? `${labels.get(path)} (${path})` : path;
}

/** API 목록 엑셀 (VIEW-011). 칸과 문구는 서버가 만드는 파일과 동일 (4.5.1) */
const endpointFile = () => ({
  name: 'PushMe 진단_API목록_20261228_1000.xlsx',
  type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  content: xlsx('API 목록', [10, 26, 50, ...ROLES.map(() => 26), 50, 26], [
    ['메서드', '호스트', '주소', ...ROLES.map((r) => r.displayName), '부르는 화면', '수집 출처'],
    ...endpointList()
      .endpoints.sort((a, b) => (a.sortKey < b.sortKey ? -1 : 1))
      .map((e) => [
        e.method,
        e.host,
        e.pathTemplate,
        ...e.access.map((a) => ACCESS_TEXT[a.result]),
        e.screenIds.map(screenText).join(', '),
        e.sources.map((s) => SOURCE_TEXT[s]).join(', '),
      ]),
  ]),
});

const notFound = (code) => ({ status: 404, error: { code, message: '찾을 수 없습니다.' } });

function route(method, url, body) {
  const { pathname } = new URL(url, 'http://mock');
  const savingRoles = method === 'PUT' && /^\/projects\/\d+\/roles$/.test(pathname);
  if (savingRoles || (method === 'POST' ? /^\/projects\/\d+\/crawl-runs$/.test(pathname) : method === 'GET' && /^\/projects\/\d+\/(crawl-runs|roles)$/.test(pathname))) {
    return crawlRoute(method, pathname, body, currentMember());
  }
  const saving = method === 'POST' && pathname === '/projects';
  if (saving || (method === 'GET' && /^\/projects(\/\d+)?$/.test(pathname)) || (['PATCH', 'DELETE'].includes(method) && /^\/projects\/\d+$/.test(pathname))) return projectRoute(method, pathname, body, currentMember());
  if (method === 'PUT' && /^\/projects\/\d+\/screen-labels$/.test(pathname)) return saveLabel(body);
  if (method !== 'GET') return { status: 501, error: { code: 'MOCK_ONLY', message: '가짜 서버에서는 조회, 프로젝트 저장과 삭제, 화면 이름 저장만 됩니다.' } };
  if (/^\/crawl-runs\/\d+\/exports\/endpoints$/.test(pathname)) return { file: endpointFile() };
  if (/^\/crawl-runs\/\d+\/exports\/postman$/.test(pathname)) return { file: postmanFile() };
  const [, diffRunId] = /^\/crawl-runs\/(\d+)\/diff$/.exec(pathname) ?? [];
  if (diffRunId) return diffRoute(Number(diffRunId), currentMember());
  // 화면 지도의 데이터는 하나라 어느 실행이든 같은 내용으로 답함
  const [, runId, part] = /^\/crawl-runs\/(\d+)(?:\/(summary|screens|screen-edges|endpoints))?$/.exec(pathname) ?? [];
  if (runId) return part ? { summary, screens: screenList, 'screen-edges': edgeList, endpoints: endpointList }[part]() : crawlRunRoute(Number(runId), currentMember());

  const [, id] = /^\/screens\/(\d+)$/.exec(pathname) ?? [];
  if (id) {
    const screen = screens.find((s) => s.screenId === Number(id));
    return screen ? screenDetail(screen) : notFound('SCREEN_NOT_FOUND');
  }

  const [, screenId, captureRoleId] = /^\/screens\/(\d+)\/captures\/(\d+)$/.exec(pathname) ?? [];
  if (screenId) {
    const screen = screens.find((s) => s.screenId === Number(screenId));
    const role = ROLES.find((r) => r.roleId === Number(captureRoleId));
    if (!screen || !role || !hasCapture(screen, role.roleId, screenAccess(screen, role))) return notFound('CAPTURE_NOT_FOUND');
    return { image: captureImage(screen, role, screenAccess(screen, role), new URL(url, 'http://mock').searchParams.get('size')) };
  }

  const [, endpointId, comparing] = /^\/endpoints\/(\d+)(\/comparisons)?$/.exec(pathname) ?? [];
  if (endpointId) {
    const roleId = new URL(url, 'http://mock').searchParams.get('roleId');
    if (!roleId) return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'roleId가 필요합니다.' } };
    const endpoint = endpoints.find((e) => e.endpointId === Number(endpointId));
    if (!endpoint) return notFound('ENDPOINT_NOT_FOUND');
    const role = ROLES.find((r) => r.roleId === Number(roleId));
    if (!role) return notFound('ROLE_NOT_FOUND');
    return (comparing ? endpointComparisons : endpointDetail)(endpoint, role, access(endpoint, role), HOST);
  }
  return notFound('NOT_FOUND');
}

export function mockServer() {
  return {
    name: 'pullkeeper-mock',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res) => {
        const isAuth = req.url.startsWith('/auth/');
        const body = await json(req).catch(() => ({}));
        const result = isAuth ? authRoute(req.url, body) : route(req.method, req.url, body);
        if (result?.image) {
          res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
          res.end(result.image.trim());
          return;
        }
        if (result?.file) {
          res.setHeader('Content-Type', result.file.type);
          res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(result.file.name)}`);
          res.end(result.file.content);
          return;
        }
        res.statusCode = result?.error ? result.status : 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(result?.error ? { error: result.error } : { data: result }));
      });
    },
  };
}