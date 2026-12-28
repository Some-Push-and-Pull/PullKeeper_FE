import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button, buttonClass } from '../../components/Button';
import { Field, inputClass } from '../../components/Field';
import { Breadcrumb } from '../../layout/Breadcrumb';
import { useCreateProject, type RunMode } from './projectApi';

const newAccount = () => ({ key: crypto.randomUUID(), alias: '', loginId: '', password: '', isDisposable: false });
const newRole = () => ({ key: crypto.randomUUID(), displayName: '', accounts: [newAccount()] });

/** 새 프로젝트 (2.1.1). 역할 순서 바꾸기와 설정 화면(2.1.5)은 담당자가 이 코드를 이어서 만든다 */
export function ProjectNewPage() {
  const navigate = useNavigate();
  const create = useCreateProject();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [excluded, setExcluded] = useState('');
  const [mode, setMode] = useState<RunMode>('SAFE');
  const [roles, setRoles] = useState([newRole()]);

  type Role = (typeof roles)[number];
  type Account = Role['accounts'][number];
  const patchRole = (key: string, patch: Partial<Role>) =>
    setRoles((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const patchAccount = (role: Role, key: string, patch: Partial<Account>) =>
    patchRole(role.key, { accounts: role.accounts.map((a) => (a.key === key ? { ...a, ...patch } : a)) });

  const failure = create.error instanceof ApiError ? create.error : null;
  const errorField = failure?.code === 'INVALID_TARGET_URL' ? 'targetBaseUrl' : failure?.field;
  const errorOf = (field: string) => (errorField === field ? failure?.message : undefined);

  return (
    <>
    <Breadcrumb current="새 프로젝트" />
    <main className="max-w-[1248px] p-6">
      <h1 className="text-xl font-semibold">새 프로젝트</h1>
      <p className="mb-5 text-note text-muted">진단 대상과 역할별 테스트 계정을 등록합니다</p>
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate(
            {
              name,
              targetBaseUrl: url,
              excludedPaths: excluded.split('\n').map((s) => s.trim()).filter(Boolean),
              defaultRunMode: mode,
              roles: roles.map((r) => ({
                displayName: r.displayName,
                accounts: r.accounts.map(({ key: _, ...account }) => account),
              })),
            },
            { onSuccess: () => navigate('/projects') },
          );
        }}
      >
        <section className="space-y-4 rounded border border-line bg-surface p-5">
          <Field label="프로젝트명" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} error={errorOf('name')} />
          <Field
            label="대상 URL"
            required
            maxLength={500}
            placeholder="https://"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            error={errorOf('targetBaseUrl')}
          />
          <label className="block">
            <span className="mb-1 block font-medium">제외 범위</span>
            <textarea
              rows={3}
              className={inputClass()}
              placeholder="/admin/system/*"
              value={excluded}
              onChange={(e) => setExcluded(e.target.value)}
            />
            <span className="text-xs text-muted">한 줄에 하나씩 적습니다. 끝의 *는 그 아래 전부를 뜻합니다. 적지 않은 곳은 모두 진단합니다. 저장, 수정, 삭제 요청을 보낼지는 실행 모드로 정합니다.</span>
          </label>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="font-bold">역할과 테스트 계정</h2>
            <p className="text-muted">권한이 높은 역할부터 위에 적습니다.</p>
          </div>
          {roles.map((role, r) => (
            <fieldset key={role.key} className="space-y-4 rounded border border-line bg-surface p-5">
              <legend className="sr-only">역할 {r + 1}</legend>
              <div className="flex items-end gap-3">
                <Field
                  className="flex-1"
                  label="직급 이름"
                  required
                  maxLength={50}
                  value={role.displayName}
                  onChange={(e) => patchRole(role.key, { displayName: e.target.value })}
                  error={errorOf(`roles[${r}].displayName`)}
                />
                {roles.length > 1 && (
                  <Button variant="secondary" onClick={() => setRoles(roles.filter((x) => x.key !== role.key))}>
                    역할 삭제
                  </Button>
                )}
              </div>
              {role.accounts.map((account, a) => {
                const at = `roles[${r}].accounts[${a}]`;
                return (
                  <div key={account.key} className="flex flex-wrap items-end gap-3">
                    <Field
                      className="min-w-32 flex-1"
                      label="별칭"
                      required
                      maxLength={50}
                      value={account.alias}
                      onChange={(e) => patchAccount(role, account.key, { alias: e.target.value })}
                      error={errorOf(`${at}.alias`)}
                    />
                    <Field
                      className="min-w-40 flex-1"
                      label="아이디"
                      required
                      maxLength={255}
                      autoComplete="off"
                      value={account.loginId}
                      onChange={(e) => patchAccount(role, account.key, { loginId: e.target.value })}
                      error={errorOf(`${at}.loginId`)}
                    />
                    <Field
                      className="min-w-40 flex-1"
                      label="비밀번호"
                      type="password"
                      required
                      maxLength={120}
                      autoComplete="new-password"
                      value={account.password}
                      onChange={(e) => patchAccount(role, account.key, { password: e.target.value })}
                      error={errorOf(`${at}.password`)}
                    />
                    <label className="flex items-center gap-2 py-2">
                      <input
                        type="checkbox"
                        checked={account.isDisposable}
                        onChange={(e) => patchAccount(role, account.key, { isDisposable: e.target.checked })}
                      />
                      일회용
                    </label>
                    {role.accounts.length > 1 && (
                      <Button
                        variant="secondary"
                        onClick={() => patchRole(role.key, { accounts: role.accounts.filter((x) => x.key !== account.key) })}
                      >
                        삭제
                      </Button>
                    )}
                  </div>
                );
              })}
              {role.accounts.length === 1 && (
                <p className="text-xs text-muted">
                  계정이 1개뿐이라 같은 역할의 다른 사용자 데이터 접근은 확인할 수 없습니다
                </p>
              )}
              <Button variant="secondary" onClick={() => patchRole(role.key, { accounts: [...role.accounts, newAccount()] })}>
                계정 추가
              </Button>
            </fieldset>
          ))}
          <Button variant="secondary" onClick={() => setRoles([...roles, newRole()])}>
            역할 추가
          </Button>
          <p className="rounded border border-line bg-surface p-5">
            <b>비로그인</b> <span className="text-muted">모든 프로젝트에 자동으로 포함됩니다</span>
          </p>
        </section>

        <fieldset className="space-y-2 rounded border border-line bg-surface p-5">
          <legend className="sr-only">실행 모드</legend>
          <p className="font-medium">실행 모드</p>
          <label className="flex items-center gap-2">
            <input type="radio" name="mode" checked={mode === 'SAFE'} onChange={() => setMode('SAFE')} />
            안전 모드
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="mode" checked={mode === 'FULL'} onChange={() => setMode('FULL')} />
            전체 실행 모드
          </label>
        </fieldset>

        {create.error && !errorField && (
          <p role="alert" className="text-danger">
            {create.error.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Link to="/projects" className={buttonClass('secondary')}>
            취소
          </Link>
          <Button type="submit" disabled={create.isPending}>
            저장
          </Button>
        </div>
      </form>
    </main>
    </>
  );
}
