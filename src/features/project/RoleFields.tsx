import { useEffect, useRef, useState, type DragEvent, type InputHTMLAttributes, type KeyboardEvent } from 'react';
import { Button, iconButtonClass } from '../../components/Button';
import { inputClass } from '../../components/Field';
import { ACCOUNT_FIELDS, accountError, hasSavedPassword, newAccount, newRole, type AccountForm, type FormErrors, type RoleForm } from './projectForm';

interface Props {
  roles: RoleForm[];
  errors: FormErrors;
  /** field는 글자를 고친 칸의 이름. 줄을 더하거나 옮겨 칸 이름이 달라졌으면 비움 */
  onChange: (roles: RoleForm[], field?: string) => void;
}

const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_52px_40px] items-center gap-x-3';

/** 역할과 테스트 계정 입력 (2.2.1, 2.2.2). 새 프로젝트와 프로젝트 설정(2.1.5)이 함께 씀. 위에 있을수록 권한이 높음 */
export function RoleFields({ roles, errors, onChange }: Props) {
  const [dragging, setDragging] = useState<string | null>(null);
  const focusLater = useFocusAfterRender();

  const patchRole = (key: string, patch: Partial<RoleForm>, field?: string) => onChange(roles.map((r) => (r.key === key ? { ...r, ...patch } : r)), field);

  const move = (key: string, to: number) => {
    const from = roles.findIndex((r) => r.key === key);
    if (from < 0 || from === to || to < 0 || to >= roles.length) return;
    const next = roles.filter((r) => r.key !== key);
    next.splice(to, 0, roles[from]);
    onChange(next);
  };

  /** 끄는 박스가 다른 박스의 가운데를 지났을 때만 자리를 바꿈. 높이가 다른 박스끼리 계속 뒤바뀌는 것을 막음 */
  const dragOver = (e: DragEvent, over: number) => {
    if (!dragging) return;
    e.preventDefault();
    const from = roles.findIndex((r) => r.key === dragging);
    const box = e.currentTarget.getBoundingClientRect();
    const middle = box.top + box.height / 2;
    if (over > from ? e.clientY > middle : e.clientY < middle) move(dragging, over);
  };

  const moveByKey = (e: KeyboardEvent, key: string, at: number) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const to = e.key === 'ArrowUp' ? at - 1 : at + 1;
    // 맨 위나 맨 아래라 움직이지 않으면 커서도 예약하지 않음. 남은 예약은 다른 칸을 쓸 때 커서를 옮김
    if (to < 0 || to >= roles.length) return;
    focusLater(`${key}-handle`);
    move(key, to);
  };

  return (
    <div className="space-y-3">
      {roles.map((role, r) => {
        const at = `roles[${r}]`;
        const nameError = errors[`${at}.displayName`];
        return (
          <fieldset
            key={role.key}
            onDragOver={(e) => dragOver(e, r)}
            onDrop={(e) => e.preventDefault()}
            className={`overflow-hidden rounded-lg border border-line bg-surface ${dragging === role.key ? 'opacity-50' : ''}`}
          >
            <legend className="sr-only">{role.displayName || `역할 ${r + 1}`}</legend>
            <div className="flex flex-wrap items-center gap-3 border-b border-line bg-soft px-3.5 py-2.5">
              {/* 파이어폭스는 button을 끌 수 없어 span을 씀 */}
              <span
                id={`${role.key}-handle`}
                role="button"
                tabIndex={0}
                draggable
                aria-label={`${role.displayName || `역할 ${r + 1}`} 순서 바꾸기. 끌거나 위아래 화살표 키로 옮김`}
                title="끌어서 순서 바꾸기"
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', '');
                  e.dataTransfer.setDragImage(e.currentTarget.closest('fieldset')!, 24, 24);
                  setDragging(role.key);
                }}
                onDragEnd={() => setDragging(null)}
                onKeyDown={(e) => moveByKey(e, role.key, r)}
                className="flex h-9 w-8 cursor-grab items-center justify-center rounded-md text-muted"
              >
                <Grip />
              </span>
              <Cell
                id={`${role.key}-name`}
                aria-label="직급 이름"
                placeholder="직급 이름"
                maxLength={50}
                value={role.displayName}
                onChange={(e) => patchRole(role.key, { displayName: e.target.value }, `${at}.displayName`)}
                error={!!nameError}
                note={nameError && `${role.key}-name-note`}
                className="w-[200px]! font-semibold"
              />
              <span className="text-note text-muted">직급 순서 {r + 1}, 계정 {role.accounts.length}개</span>
              <Button
                variant="secondary"
                disabled={roles.length === 1}
                title={roles.length === 1 ? '역할은 하나 이상 필요합니다' : undefined}
                onClick={() => {
                  focusLater('role-add');
                  onChange(roles.filter((x) => x.key !== role.key));
                }}
                className="ml-auto"
              >
                역할 삭제
              </Button>
              {nameError && <Wrong id={`${role.key}-name-note`} className="basis-full pl-11">{nameError}</Wrong>}
            </div>

            <div className="space-y-2 px-3.5 pt-3 pb-3.5">
              <div aria-hidden className={`${COLUMNS} text-note font-medium`}>
                <span>계정 별칭</span>
                <span>아이디</span>
                <span>비밀번호</span>
                <span className="text-center">일회용</span>
              </div>
              {role.accounts.map((account, a) => (
                <AccountRow
                  key={account.key}
                  account={account}
                  at={`${at}.accounts[${a}]`}
                  errors={errors}
                  onChange={(patch, field) =>
                    patchRole(role.key, { accounts: role.accounts.map((x) => (x.key === account.key ? { ...x, ...patch } : x)) }, field)
                  }
                  onRemove={
                    role.accounts.length === 1
                      ? undefined
                      : () => {
                          focusLater(`${role.key}-add`);
                          patchRole(role.key, { accounts: role.accounts.filter((x) => x.key !== account.key) });
                        }
                  }
                />
              ))}
              {role.accounts.length === 1 && (
                <p className="rounded-md bg-warning-soft px-3 py-2 text-note text-warning inset-ring inset-ring-warning-line">
                  계정이 1개뿐이라 같은 역할의 다른 사용자 데이터 접근은 확인할 수 없습니다
                </p>
              )}
              <Button
                id={`${role.key}-add`}
                variant="secondary"
                onClick={() => {
                  const account = newAccount();
                  focusLater(`${account.key}-alias`);
                  patchRole(role.key, { accounts: [...role.accounts, account] });
                }}
              >
                + 계정 추가
              </Button>
            </div>
          </fieldset>
        );
      })}

      <Button
        id="role-add"
        variant="secondary"
        onClick={() => {
          const role = newRole();
          focusLater(`${role.key}-name`);
          onChange([...roles, role]);
        }}
      >
        + 역할 추가
      </Button>
      <div className="flex flex-wrap items-center gap-2.5 rounded-md border border-dashed border-line-strong bg-soft px-4 py-3.5">
        <Lock />
        <strong className="font-semibold">비로그인</strong>
        <span className="text-note">모든 프로젝트에 자동으로 포함됩니다. 계정은 필요 없습니다</span>
      </div>
      <p className="text-note text-muted">
        탈퇴와 비밀번호 변경은 전체 실행 모드일 때, 일회용으로 체크한 계정에서만 실행합니다. 비밀번호는 저장 후 다시 보여 주지 않습니다
      </p>
    </div>
  );
}

/** 계정 한 줄. onRemove가 없으면 마지막 남은 계정이라 지울 수 없음 */
function AccountRow({ account, at, errors, onChange, onRemove }: {
  account: AccountForm;
  /** 칸 이름의 앞부분. 예: roles[0].accounts[1] */
  at: string;
  errors: FormErrors;
  onChange: (patch: Partial<AccountForm>, field: string) => void;
  onRemove?: () => void;
}) {
  const wrong = accountError(account, at, errors);
  const note = `${account.key}-note`;
  return (
    <>
      <div className={COLUMNS}>
        {ACCOUNT_FIELDS.map(({ field, label, placeholder, maxLength }) => (
          <Cell
            key={field}
            id={`${account.key}-${field}`}
            type={field === 'password' ? 'password' : 'text'}
            autoComplete={field === 'password' ? 'new-password' : 'off'}
            aria-label={label}
            placeholder={field === 'password' && hasSavedPassword(account) ? '저장됨' : placeholder}
            maxLength={maxLength}
            value={account[field]}
            onChange={(e) => onChange({ [field]: e.target.value }, `${at}.${field}`)}
            error={!!errors[`${at}.${field}`]}
            note={wrong && note}
          />
        ))}
        <input
          type="checkbox"
          aria-label="일회용"
          checked={account.isDisposable}
          onChange={(e) => onChange({ isDisposable: e.target.checked }, `${at}.isDisposable`)}
          className="size-[18px]! justify-self-center"
        />
        <button
          type="button"
          aria-label="계정 삭제"
          title={onRemove ? '계정 삭제' : '계정은 하나 이상 필요합니다'}
          disabled={!onRemove}
          onClick={onRemove}
          className={`${iconButtonClass} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          ×
        </button>
      </div>
      {wrong && <Wrong id={note}>{wrong}</Wrong>}
    </>
  );
}

/** 이름표 없이 박스 안에 놓는 입력칸. note는 오류 문구의 id */
function Cell({ error, note, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { error: boolean; note?: string }) {
  return <input aria-invalid={error} aria-describedby={error ? note : undefined} className={`${inputClass(error)} bg-surface! ${className}`} {...props} />;
}

function Wrong({ id, className = '', children }: { id: string; className?: string; children: string }) {
  return <p id={id} className={`text-note font-medium text-danger ${className}`}>{children}</p>;
}

/** 줄을 더하거나 옮긴 뒤 커서를 둘 칸. 새 줄은 다음에 그려지므로 그린 다음에 옮김 */
function useFocusAfterRender() {
  const target = useRef<string | null>(null);
  useEffect(() => {
    if (!target.current) return;
    document.getElementById(target.current)?.focus();
    target.current = null;
  });
  return (id: string) => { target.current = id; };
}

const Grip = () => (
  <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden fill="currentColor">
    {[2, 8, 14].map((y) => [2, 8].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
  </svg>
);

const Lock = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="shrink-0">
    <rect x="2" y="5" width="8" height="6" rx="1" fill="currentColor" />
    <path d="M4 5V3.6a2 2 0 0 1 4 0V5" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);