import { expect, test } from 'vitest';
import { ApiError } from '../../api/client';
import type { Project, Role } from './projectApi';
import { checkProject, fieldErrors, newAccount, newRole, toForm, toInfoPatch, toRoleSaves } from './projectForm';

const project: Project = {
  projectId: 1,
  name: 'PushMe 진단',
  targetBaseUrl: 'https://pushme.lab',
  excludedPaths: ['/logout', '/admin/*'],
  defaultRunMode: 'SAFE',
  currentCrawlRunId: null,
  createdAt: '2026-12-27T09:30:00',
  updatedAt: '2026-12-27T09:30:00',
};
const roles: Role[] = [
  { roleId: 3, displayName: '관리자', isAnonymous: false, accounts: [{ accountId: 7, alias: 'admin', loginId: 'admin@pushme.md', isDisposable: false }] },
  { roleId: 4, displayName: '비로그인', isAnonymous: true, accounts: [] },
];

test('저장된 값으로 입력칸을 채우고 비로그인은 뺌', () => {
  const form = toForm(project, roles);
  expect(form.excluded).toBe('/logout\n/admin/*');
  expect(form.roles.map((r) => r.displayName)).toEqual(['관리자']);
  expect(form.roles[0].accounts[0].password).toBe('');
});

test('저장된 계정은 비밀번호를 비워도 되고, 새 계정은 안 됨', () => {
  const form = toForm(project, roles);
  expect(checkProject(form)).toEqual({});
  form.roles[0].accounts.push({ ...newAccount(), alias: 'admin2', loginId: 'admin2@pushme.md' });
  expect(checkProject(form)).toEqual({ 'roles[0].accounts[1].password': '비밀번호를 입력하세요' });
});

test('저장된 역할과 계정은 번호를 함께 보내고, 새것은 번호가 없음', () => {
  const [saved, added] = toRoleSaves([...toForm(project, roles).roles, newRole()]);
  expect(saved).toEqual({ roleId: 3, displayName: '관리자', accounts: [{ accountId: 7, alias: 'admin', loginId: 'admin@pushme.md', isDisposable: false }] });
  expect(saved.accounts[0]).not.toHaveProperty('password');
  expect(added.roleId).toBeUndefined();
  expect(added.accounts[0]).not.toHaveProperty('accountId');
});

test('기본 정보는 바뀐 칸만 보냄. 빈 줄과 앞뒤 공백만 다르면 안 바뀐 것으로 봄', () => {
  const stored = toForm(project, roles);
  expect(toInfoPatch(stored, { ...stored, excluded: ' /logout \n\n/admin/*' })).toBeUndefined();
  expect(toInfoPatch(stored, { ...stored, name: '새 이름', excluded: '/logout' })).toEqual({ name: '새 이름', excludedPaths: ['/logout'] });
});

test('서버가 알려 준 틀린 칸', () => {
  expect(fieldErrors(new ApiError(400, 'VALIDATION_ERROR', '이름을 입력하세요.', 'name'))).toEqual({ name: '이름을 입력하세요.' });
  expect(fieldErrors(new ApiError(400, 'INVALID_TARGET_URL', ''))).toHaveProperty('targetBaseUrl');
  expect(fieldErrors(new Error('끊김'))).toEqual({});
});