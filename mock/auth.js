/** 가짜 서버의 로그인. 서버를 끄면 가입한 회원과 잠금이 모두 사라짐 */

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;
const RESET_MS = 30 * 60 * 1000;

const members = new Map([['tester01', { email: 'tester01@example.com', password: 'mock1234' }]]);
const failures = new Map();
const lockedUntil = new Map();
// 다른 화면을 만들 때 로그인을 거치지 않게 처음부터 로그인된 상태로 시작
let current = 'tester01';

const fail = (status, code, message) => ({ status, error: { code, message } });
const session = () => ({ accessToken: 'mock-token', displayName: current });

function login({ loginId = '', password = '' }) {
  const id = loginId.trim().toLowerCase();
  if ((lockedUntil.get(id) ?? 0) > Date.now()) return fail(423, 'ACCOUNT_LOCKED', '계정이 잠겼습니다. 15분 뒤에 다시 시도하세요.');
  if (members.get(id)?.password !== password) {
    const count = (failures.get(id) ?? 0) + 1;
    failures.set(id, count % MAX_FAILURES);
    if (count === MAX_FAILURES) lockedUntil.set(id, Date.now() + LOCK_MS);
    return fail(401, 'INVALID_CREDENTIALS', '아이디 또는 비밀번호가 올바르지 않습니다.');
  }
  failures.delete(id);
  current = id;
  return session();
}

/** 메일 대신 dev:mock을 켠 창에 내용을 찍음. 가입 여부와 관계없이 응답은 같음 */
function findId({ email = '' }) {
  const [id] = [...members].find(([, m]) => m.email === email.toLowerCase()) ?? [];
  console.log(id ? `[가짜 메일] 아이디는 ${id}입니다` : '[가짜 메일] 가입하지 않은 이메일이라 보내지 않음');
  return null;
}

// 마지막에 보낸 재설정 링크. 새 링크를 보내면 앞의 링크는 못 쓰게 됨
let resetLink = null;

function sendResetLink({ loginId = '', email = '' }) {
  if (members.get(loginId)?.email !== email.toLowerCase()) {
    console.log('[가짜 메일] 아이디와 이메일이 맞지 않아 보내지 않음');
    return null;
  }
  resetLink = { token: crypto.randomUUID(), id: loginId, expiresAt: Date.now() + RESET_MS };
  console.log(`[가짜 메일] http://localhost:5174/reset-password#token=${resetLink.token}`);
  return null;
}

function resetPassword({ token, newPassword }) {
  if (!resetLink || resetLink.token !== token || resetLink.expiresAt < Date.now()) return fail(400, 'INVALID_TOKEN', '링크가 만료되었거나 이미 쓴 링크입니다.');
  const { id } = resetLink;
  resetLink = null;
  members.get(id).password = newPassword;
  failures.delete(id);
  lockedUntil.delete(id);
  if (current === id) current = null;
  return null;
}

function signup({ loginId, email, password }) {
  if (members.has(loginId)) return fail(409, 'LOGIN_ID_DUPLICATED', '이미 쓰는 아이디입니다.');
  // 이미 가입된 이메일은 새 회원을 만들지 않지만 응답은 같음
  if (![...members.values()].some((m) => m.email === email.toLowerCase())) members.set(loginId, { email: email.toLowerCase(), password });
  return null;
}

/** 지금 로그인한 회원의 아이디 */
export const currentMember = () => current;

/** /auth/ 주소의 응답 */
export function authRoute(pathname, body) {
  if (pathname === '/auth/login') return login(body);
  if (pathname === '/auth/signup') return signup(body);
  if (pathname === '/auth/find-id') return findId(body);
  if (pathname === '/auth/password-reset') return sendResetLink(body);
  if (pathname === '/auth/password-reset/confirm') return resetPassword(body);
  if (pathname === '/auth/refresh') return current ? session() : fail(401, 'UNAUTHORIZED', '로그인이 필요합니다.');
  if (pathname === '/auth/logout') {
    current = null;
    return null;
  }
  return fail(404, 'NOT_FOUND', '찾을 수 없습니다.');
}
