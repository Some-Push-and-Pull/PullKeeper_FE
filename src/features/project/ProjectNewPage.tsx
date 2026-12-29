import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button, buttonClass } from '../../components/Button';
import { AreaField, Field } from '../../components/Field';
import { useErrorFocus } from '../../components/useErrorFocus';
import { Breadcrumb } from '../../layout/Breadcrumb';
import { useCreateProject, type RunMode } from './projectApi';
import { checkProject, newRole, toNewProject, URL_ERROR, type FormErrors, type ProjectForm } from './projectForm';
import { RoleFields } from './RoleFields';

const MODES: { value: RunMode; label: string; note: string }[] = [
  { value: 'SAFE', label: '안전 모드', note: '조회 요청만 보냅니다. 데이터를 바꾸는 요청은 보내지 않고 내용만 기록합니다' },
  { value: 'FULL', label: '전체 실행 모드', note: '제외 범위가 아니면 저장, 수정, 삭제 요청까지 보냅니다' },
];

/** 새 프로젝트 (2.1.1). 저장만 하고 구조 파악은 시작하지 않음 */
export function ProjectNewPage() {
  const navigate = useNavigate();
  const create = useCreateProject();
  const { form, markSent } = useErrorFocus(create.isPending);
  const [errors, setErrors] = useState<FormErrors>({});
  const [values, setValues] = useState<ProjectForm>(() => ({ name: '', targetBaseUrl: '', excluded: '', defaultRunMode: 'SAFE', roles: [newRole()] }));

  /** 값을 바꾸고 그 칸의 오류를 지움. 역할은 순서가 바뀔 수 있어 역할의 오류를 모두 지움 */
  const change = (patch: Partial<ProjectForm>) => {
    setValues((old) => ({ ...old, ...patch }));
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([field]) => !Object.keys(patch).some((key) => field.startsWith(key)))));
  };

  const submit = () => {
    if (create.isPending) return;
    markSent();
    const found = checkProject(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return create.reset();
    create.mutate(toNewProject(values), {
      onSuccess: () => navigate('/projects', { state: { saved: true } }),
      onError: (e) => setErrors(fieldErrors(e)),
    });
  };

  return (
    <>
      <Breadcrumb current="새 프로젝트" />
      <main className="px-6 pt-6 pb-8">
        <h1 className="text-xl font-semibold">새 프로젝트</h1>
        <p className="mb-5 text-note text-muted">진단 대상과 역할별 테스트 계정을 등록합니다</p>
        <form
          ref={form}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="max-w-[1200px] rounded-lg border border-line bg-surface"
        >
          <div className="space-y-5 p-6">
            <Field
              label="프로젝트명"
              required
              maxLength={100}
              placeholder="예: [고객사] 웹 진단"
              value={values.name}
              onChange={(e) => change({ name: e.target.value })}
              error={errors.name}
            />
            <Field
              label="대상 URL"
              required
              maxLength={500}
              inputMode="url"
              placeholder="https://"
              hint="구조 파악을 시작할 주소 하나를 입력합니다"
              value={values.targetBaseUrl}
              onChange={(e) => change({ targetBaseUrl: e.target.value })}
              error={errors.targetBaseUrl}
            />
            <AreaField
              label="제외 범위 (선택)"
              rows={4}
              placeholder="한 줄에 URL 또는 경로 하나"
              hint="적지 않은 곳은 모두 진단합니다. 제외 범위에는 요청을 보내지 않습니다. 끝에 *를 붙이면 그 아래 전부를 뺍니다. 저장, 수정, 삭제 요청을 보낼지는 아래 실행 모드로 정합니다"
              value={values.excluded}
              onChange={(e) => change({ excluded: e.target.value })}
              error={errors.excludedPaths}
            />
            <hr className="border-line" />
            <section className="space-y-3">
              <SectionTitle title="역할 및 테스트 계정" note="권한이 높은 역할을 위에 놓아 주세요" />
              <RoleFields roles={values.roles} onChange={(roles) => change({ roles })} errorOf={(field) => errors[field]} />
            </section>
            <hr className="border-line" />
            <section className="space-y-2.5">
              <SectionTitle title="실행 모드" note="시작 확인창에서 다시 확인하고 바꿀 수 있습니다" />
              <div role="radiogroup" aria-label="실행 모드" className="flex flex-wrap gap-3">
                {MODES.map(({ value, label, note }) => (
                  <label
                    key={value}
                    className="flex flex-[1_1_320px] cursor-pointer gap-3 rounded-lg border border-line p-4 has-checked:border-brand has-checked:bg-brand-soft has-checked:inset-ring-[0.5px] has-checked:inset-ring-brand"
                  >
                    <input
                      type="radio"
                      name="mode"
                      checked={values.defaultRunMode === value}
                      onChange={() => change({ defaultRunMode: value })}
                      className="mt-0.5 size-[18px]! shrink-0"
                    />
                    <span>
                      <strong className="block font-semibold">{label}</strong>
                      <span className="mt-1 block text-note text-muted">{note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
            {create.isError && Object.keys(errors).length === 0 && <SaveError error={create.error} />}
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
            <Link to="/projects" className={buttonClass('secondary')}>취소</Link>
            <Button type="submit" disabled={create.isPending}>저장</Button>
          </div>
        </form>
      </main>
    </>
  );
}

/** 서버가 알려 준 틀린 칸. 어느 칸인지 모르면 비움 */
function fieldErrors(error: Error): FormErrors {
  if (!(error instanceof ApiError)) return {};
  if (error.code === 'INVALID_TARGET_URL') return { targetBaseUrl: URL_ERROR };
  return error.field ? { [error.field]: error.message } : {};
}

/** 어느 칸이 틀렸는지 말할 수 없는 오류. 예: 이름 겹침, 서버 오류, 연결 끊김 */
function SaveError({ error }: { error: Error }) {
  const known = error instanceof ApiError && error.status < 500;
  return (
    <p role="alert" className="font-medium text-danger">
      {known ? error.message : '프로젝트를 저장하지 못했습니다. 잠시 후 다시 시도하세요.'}
    </p>
  );
}

function SectionTitle({ title, note }: { title: string; note: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold">{title}<span aria-hidden> *</span></h2>
      <p className="text-note text-muted">{note}</p>
    </div>
  );
}
