/** 가짜 서버의 프로젝트. 서버를 끄면 새로 만든 프로젝트는 사라짐 */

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
      if (!account.password) return `${at}.password: 비밀번호를 입력하세요.`;
    }
  }
  return null;
}

function create(owner, body) {
  const error = findError(body);
  if (error) return fail(400, 'VALIDATION_ERROR', error);
  if (!/^https?:\/\/[^/\s]+/i.test(body.targetBaseUrl.trim())) return fail(400, 'INVALID_TARGET_URL', 'http:// 또는 https://로 시작하는 주소를 입력하세요.');

  const names = body.roles.map((role) => role.displayName.trim());
  const aliases = body.roles.flatMap((role) => role.accounts.map((account) => account.alias.trim()));
  if (names.includes('비로그인') || new Set(names).size < names.length || new Set(aliases).size < aliases.length) {
    return fail(400, 'DUPLICATED_NAME', '직급 이름이나 계정 별칭이 겹칩니다.');
  }

  // 한국 시각을 서버와 같은 모양으로 만듦
  const now = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 19);
  const project = {
    owner,
    projectId: projects.length + 1,
    name: body.name.trim(),
    targetBaseUrl: body.targetBaseUrl.trim().replace(/\/+$/, ''),
    excludedPaths: body.excludedPaths,
    defaultRunMode: body.defaultRunMode,
    currentCrawlRunId: null,
    latestRun: null,
    createdAt: now,
    updatedAt: now,
    // 서버처럼 비밀번호는 응답에 나오지 않게 뺌
    roles: body.roles.map((role) => ({
      displayName: role.displayName.trim(),
      accounts: role.accounts.map(({ password, ...account }) => account),
    })),
  };
  projects.unshift(project);
  return { projectId: project.projectId };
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
  const { owner, latestRun, roles, ...detail } = project;
  return detail;
}
