import { ApiError } from '../../api/client';
import type { NewProject, RunMode } from './projectApi';

/** 새 프로젝트 입력값과 규칙 (2.1.1). 서버도 같은 규칙으로 다시 검사함 */

// key는 줄을 구분하는 값. 서버에는 보내지 않음
export const newAccount = () => ({ key: crypto.randomUUID() as string, alias: '', loginId: '', password: '', isDisposable: false });
export const newRole = () => ({ key: crypto.randomUUID() as string, displayName: '', accounts: [newAccount()] });

export type AccountForm = ReturnType<typeof newAccount>;
export type RoleForm = ReturnType<typeof newRole>;

export interface ProjectForm {
  name: string;
  targetBaseUrl: string;
  /** 한 줄에 URL 또는 경로 하나 */
  excluded: string;
  defaultRunMode: RunMode;
  roles: RoleForm[];
}

/** 칸 이름과 오류 문구. 칸 이름은 서버의 오류와 같음. 예: name, roles[0].displayName */
export type FormErrors = Record<string, string>;

export const URL_ERROR = 'http:// 또는 https://로 시작하는 주소를 입력하세요';

function isWebUrl(value: string) {
  const url = value.trim();
  // new URL은 https:주소처럼 //가 없어도 받으므로 앞부분을 따로 확인함
  return /^https?:\/\/[^/\s]/i.test(url) && !/\s/.test(url) && URL.canParse(url);
}

/** 계정 줄의 입력칸. 순서와 길이는 PROJ-001과 같음 */
export const ACCOUNT_FIELDS = [
  { field: 'alias', label: '계정 별칭', placeholder: '별칭', maxLength: 50 },
  { field: 'loginId', label: '아이디', placeholder: '아이디', maxLength: 255 },
  { field: 'password', label: '비밀번호', placeholder: '비밀번호', maxLength: 120 },
] as const;

// 비밀번호는 공백도 글자로 봄. 서버와 같음
const isBlank = (account: AccountForm, field: (typeof ACCOUNT_FIELDS)[number]['field']) =>
  field === 'password' ? !account.password : !account[field].trim();

/** 역할과 계정의 틀린 칸 (2.2.1). 직급 이름과 계정 별칭은 한 프로젝트 안에서 겹칠 수 없음 */
function checkRoles(roles: RoleForm[]): FormErrors {
  const errors: FormErrors = {};
  const names = new Set<string>();
  const aliases = new Set<string>();
  roles.forEach((role, r) => {
    const name = role.displayName.trim();
    if (!name) errors[`roles[${r}].displayName`] = '직급 이름을 입력하세요';
    else if (name === '비로그인') errors[`roles[${r}].displayName`] = '비로그인은 자동으로 포함되어 직급 이름으로 쓸 수 없습니다';
    else if (names.has(name)) errors[`roles[${r}].displayName`] = '직급 이름이 겹칩니다';
    names.add(name);

    role.accounts.forEach((account, a) => {
      const at = `roles[${r}].accounts[${a}]`;
      for (const { field, placeholder } of ACCOUNT_FIELDS) {
        if (isBlank(account, field)) errors[`${at}.${field}`] = `${withObject(placeholder)} 입력하세요`;
      }
      const alias = account.alias.trim();
      if (alias && aliases.has(alias)) errors[`${at}.alias`] = '계정 별칭이 겹칩니다';
      aliases.add(alias);
    });
  });
  return errors;
}

const hasFinal = (word: string) => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0;
const withObject = (word: string) => word + (hasFinal(word) ? '을' : '를');

/** 계정 한 줄의 오류를 한 문장으로 모음. 예: 아이디와 비밀번호를 입력하세요 */
export function accountError(account: AccountForm, at: string, errors: FormErrors): string | undefined {
  const wrong = ACCOUNT_FIELDS.filter(({ field }) => errors[`${at}.${field}`]);
  const blank = wrong.filter(({ field }) => isBlank(account, field)).map(({ placeholder }) => placeholder);
  const others = wrong.filter(({ field }) => !isBlank(account, field)).map(({ field }) => errors[`${at}.${field}`]);
  if (blank.length > 0) {
    const [first, second] = blank;
    others.push(`${withObject(blank.length === 2 ? `${first}${hasFinal(first) ? '과' : '와'} ${second}` : blank.join(', '))} 입력하세요`);
  }
  return others.join('. ') || undefined;
}

/** 틀린 칸만 담아 돌려줌 */
export function checkProject({ name, targetBaseUrl, roles }: ProjectForm): FormErrors {
  const errors = checkRoles(roles);
  if (!name.trim()) errors.name = '프로젝트 이름을 입력하세요';
  if (!isWebUrl(targetBaseUrl)) errors.targetBaseUrl = URL_ERROR;
  return errors;
}

/** 서버가 알려 준 틀린 칸. 어느 칸인지 모르면 비움 */
export function fieldErrors(error: Error): FormErrors {
  if (!(error instanceof ApiError)) return {};
  if (error.code === 'INVALID_TARGET_URL') return { targetBaseUrl: URL_ERROR };
  return error.field ? { [error.field]: error.message } : {};
}

/** 화면의 입력값을 PROJ-001 요청으로 바꿈 */
export const toNewProject = (form: ProjectForm): NewProject => ({
  name: form.name,
  targetBaseUrl: form.targetBaseUrl,
  excludedPaths: form.excluded.split('\n').map((line) => line.trim()).filter(Boolean),
  defaultRunMode: form.defaultRunMode,
  roles: form.roles.map((role) => ({
    displayName: role.displayName,
    accounts: role.accounts.map(({ key: _, ...account }) => account),
  })),
});