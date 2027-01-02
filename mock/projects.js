/** 가짜 서버의 프로젝트. 서버를 끄면 새로 만들거나 고친 내용은 사라짐 */

const RUN_ID = 12;

const projects = [
  {
    owner: 'tester01',
    projectId: 1,
    name: 'PushMe 진단',
    targetBaseUrl: 'https://pushme.lab',
    excludedPaths: ['/logout'],
    defaultRunMode: 'FULL',
    currentCrawlRunId: RUN_ID,
    latestRun: { crawlRunId: RUN_ID, status: 'DONE', createdAt: '2026-12-28T10:00:00' },
    createdAt: '2026-12-27T09:30:00',
    updatedAt: '2026-12-27T09:30:00',
    roles: [
      { displayName: '관리자', accounts: [{ alias: 'admin', loginId: 'admin@pushme.md', isDisposable: false }] },
      { displayName: '팀장', accounts: [{ alias: 'lead1', loginId: 'lead@pushme.md', isDisposable: false }] },
      {
        displayName: '사원',
        accounts: [
          { alias: 'staff1', loginId: 'staff1@pushme.md', isDisposable: false },
          { alias: 'staff2', loginId: 'staff2@pushme.md', isDisposable: true },
        ],
      },
    ],
  },
];

const fail = (status, code, message) => ({ status, error: { code, message } });

/** 서버처럼 처음 찾은 틀린 칸 하나만 답함 */
function findError({ name, targetBaseUrl, roles = [] }) {
  const blank = (value) => !value?.trim();
  if (blank(name)) return 'name: 프로젝트 이름을 입력하세요.';
  if (blank(targetBaseUrl)) return 'targetBaseUrl: 대상 URL을 입력하세요.';
  for (const [r, role] of roles.entries()) {
    if (blank(role.displayName)) return `roles[${r}].displayName: 직급 이름을 입력하세요.`;
    for (const [a, account] of role.accounts.entries()) {
      const at = `roles[${r}].accounts[${a}]`;
      if (blank(account.alias)) return `${at}.alias: 별칭을 입력하세요.`;
      if (blank(account.loginId)) return `${at}.loginId: 아이디를 입력하세요.`;
      if (!account.password && !account.accountId) return `${at}.password: 비밀번호를 입력하세요.`;
    }
  }
  return null;
}

/** 틀린 곳이 있으면 오류 응답, 없으면 null */
function check(body) {
  const error = findError(body);
  if (error) return fail(400, 'VALIDATION_ERROR', error);
  if (!/^https?:\/\/[^/\s]+/i.test(body.targetBaseUrl.trim())) return fail(400, 'INVALID_TARGET_URL', 'http:// 또는 https://로 시작하는 주소를 입력하세요.');

  const names = body.roles.map((role) => role.displayName.trim());
  const aliases = body.roles.flatMap((role) => role.accounts.map((account) => account.alias.trim()));
  if (names.includes('비로그인') || new Set(names).size < names.length || new Set(aliases).size < aliases.length) {
    return fail(400, 'DUPLICATED_NAME', '직급 이름이나 계정 별칭이 겹칩니다.');
  }
  return null;
}

const cleanUrl = (url) => url.trim().replace(/\/+$/, '');

/** 서버처럼 비밀번호는 응답에 나오지 않게 뺌. 번호는 응답할 때 순서로 매기므로 저장하지 않음 */
const cleanRoles = (roles) =>
  roles.map((role) => ({
    displayName: role.displayName.trim(),
    accounts: role.accounts.map(({ password, accountId, ...account }) => account),
  }));

let lastId = projects.length;

function create(owner, body) {
  const error = check(body);
  if (error) return error;

  // 한국 시각을 서버와 같은 모양으로 만듦
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 19);
  const project = {
    owner,
    projectId: (lastId += 1),
    name: body.name.trim(),
    targetBaseUrl: cleanUrl(body.targetBaseUrl),
    excludedPaths: body.excludedPaths,
    defaultRunMode: body.defaultRunMode,
    currentCrawlRunId: null,
    latestRun: null,
    createdAt: now,
    updatedAt: now,
    roles: cleanRoles(body.roles),
  };
  projects.unshift(project);
  return { projectId: project.projectId };
}

/** 프로젝트 고치기 (PROJ-004). 보낸 칸만 바꿈 */
function update(project, body) {
  const next = { ...project, ...body };
  const error = check({ ...next, roles: [] });
  if (error) return error;
  Object.assign(project, next, { name: next.name.trim(), targetBaseUrl: cleanUrl(next.targetBaseUrl) });
  return { projectId: project.projectId };
}

/** 역할과 계정 저장 (PROJ-006) */
export function saveRoles(project, { roles }) {
  const error = check({ ...project, roles });
  if (error) return error;
  project.roles = cleanRoles(roles);
  return { projectId: project.projectId };
}

/** 프로젝트 삭제 (PROJ-005). 대기 중이거나 도는 중이면 거절함 */
function remove(project) {
  if (['QUEUED', 'RUNNING'].includes(project.latestRun?.status)) return fail(409, 'RUN_ALREADY_ACTIVE', '이미 진행 중인 구조 파악이 있습니다.');
  projects.splice(projects.indexOf(project), 1);
  return null;
}

/** 내가 만든 프로젝트 하나. 없으면 undefined */
export const findProject = (me, id) => projects.find((p) => p.owner === me && p.projectId === id);

/** /projects 주소의 응답. 내가 만든 프로젝트만 보임 */
export function projectRoute(method, pathname, body, me) {
  const mine = projects.filter((p) => p.owner === me);
  if (pathname === '/projects') {
    if (method === 'POST') return create(me, body);
    return { projects: mine.map(({ owner, excludedPaths, defaultRunMode, updatedAt, roles, ...item }) => item) };
  }
  const project = mine.find((p) => pathname === `/projects/${p.projectId}`);
  if (!project) return fail(404, 'PROJECT_NOT_FOUND', '프로젝트를 찾을 수 없습니다.');
  if (method === 'PATCH') return update(project, body);
  if (method === 'DELETE') return remove(project);
  const { owner, latestRun, roles, ...detail } = project;
  return detail;
}