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

/** 틀린 칸만 담아 돌려줌 */
export function checkProject({ name, targetBaseUrl }: ProjectForm): FormErrors {
  const errors: FormErrors = {};
  if (!name.trim()) errors.name = '프로젝트 이름을 입력하세요';
  if (!isWebUrl(targetBaseUrl)) errors.targetBaseUrl = URL_ERROR;
  return errors;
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
