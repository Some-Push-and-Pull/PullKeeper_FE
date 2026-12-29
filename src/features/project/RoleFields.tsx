import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { newAccount, newRole, type AccountForm, type RoleForm } from './projectForm';

/** 역할과 테스트 계정 입력 (2.2.1). 새 프로젝트와 프로젝트 설정(2.1.5)이 함께 씀 */
// TODO: 역할 박스 디자인, 끌어서 순서 바꾸기, 빈 칸 확인 추가 (T24)
export function RoleFields({ roles, onChange, errorOf }: { roles: RoleForm[]; onChange: (roles: RoleForm[]) => void; errorOf: (field: string) => string | undefined }) {
  const patchRole = (key: string, patch: Partial<RoleForm>) => onChange(roles.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const patchAccount = (role: RoleForm, key: string, patch: Partial<AccountForm>) =>
    patchRole(role.key, { accounts: role.accounts.map((a) => (a.key === key ? { ...a, ...patch } : a)) });

  return (
    <div className="space-y-3">
      {roles.map((role, r) => (
        <fieldset key={role.key} className="space-y-4 rounded-lg border border-line p-4">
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
              <Button variant="secondary" onClick={() => onChange(roles.filter((x) => x.key !== role.key))}>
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
      <Button variant="secondary" onClick={() => onChange([...roles, newRole()])}>
        역할 추가
      </Button>
      <p className="rounded-lg border border-line p-4">
        <b>비로그인</b> <span className="text-muted">모든 프로젝트에 자동으로 포함됩니다</span>
      </p>
    </div>
  );
}
