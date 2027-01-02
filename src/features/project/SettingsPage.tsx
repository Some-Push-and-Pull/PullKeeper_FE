import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useBlocker, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { AreaField, Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { Failed, Loading, Saved } from '../../components/States';
import { useErrorFocus } from '../../components/useErrorFocus';
import { isActive, useCrawlRun, useCrawlRuns, type CrawlRun } from '../crawl/crawlApi';
import { DeleteProject } from './DeleteProject';
import { ModeFields, SectionTitle } from './FormParts';
import { useProject, useRoles, useSaveSettings, type Project, type Role } from './projectApi';
import { checkProject, fieldErrors, toForm, toInfoPatch, toRoleSaves, type FormErrors, type ProjectForm } from './projectForm';
import { RoleFields } from './RoleFields';

/** 프로젝트 설정 (2.1.5). 수정(2.1.3)과 삭제(2.1.4)를 여기서 함 */
export function SettingsPage() {
  const { projectId = '' } = useParams();
  // 다른 프로젝트로 옮기면 앞 프로젝트의 입력값이 남지 않게 새로 그림
  return <Settings key={projectId} projectId={projectId} />;
}

function Settings({ projectId }: { projectId: string }) {
  const project = useProject(projectId);
  const roles = useRoles(projectId);
  /** 저장한 횟수. 바뀌면 서버가 저장한 값으로 입력칸을 새로 그림 */
  const [savedCount, setSavedCount] = useState(0);

  // 입력칸은 처음 한 번만 채우므로, 전에 받아 둔 옛 값이 아니라 지금 받은 값을 기다림
  if (!project.isFetchedAfterMount || !roles.isFetchedAfterMount) return <Loading rows={6} />;
  if (!project.data || !roles.data) {
    const retry = () => {
      project.refetch();
      roles.refetch();
    };
    return <Failed message="프로젝트 설정을 불러오지 못했습니다." error={project.error ?? roles.error} onRetry={retry} />;
  }
  return <SettingsForm key={savedCount} project={project.data} roles={roles.data} isSaved={savedCount > 0} onSaved={() => setSavedCount(savedCount + 1)} />;
}

interface Props {
  project: Project;
  roles: Role[];
  /** 방금 저장했는지. 저장했다는 안내를 보여 줌 */
  isSaved: boolean;
  onSaved: () => void;
}

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function SettingsForm({ project, roles, isSaved, onSaved }: Props) {
  const { data: runs } = useCrawlRuns(project.projectId);
  const save = useSaveSettings(project.projectId);
  const { form, markSent } = useErrorFocus(save.isPending);
  const [errors, setErrors] = useState<FormErrors>({});
  /** 서버에 저장된 값. "취소"를 누르면 이 값으로 되돌림 */
  const [stored, setStored] = useState<ProjectForm>(() => toForm(project, roles));
  const [values, setValues] = useState(stored);
  /** 저장하지 못한 부분. 그 부분에만 이유를 보여 줌 */
  const [failed, setFailed] = useState<Part>('info');

  const isChanged = !isSame(values, stored);
  const leave = useLeaveCheck(isChanged);
  const latest = runs?.[0];
  const activeRun = latest && isActive(latest.status) ? latest : undefined;

  /** 값을 바꾸고 field로 시작하는 칸의 오류를 지움 */
  const change = (patch: Partial<ProjectForm>, field = Object.keys(patch)[0]) => {
    setValues((old) => ({ ...old, ...patch }));
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([name]) => !name.startsWith(field))));
  };

  const cancel = () => {
    setValues(stored);
    setErrors({});
    save.reset();
  };

  const submit = () => {
    if (save.isPending || !isChanged) return;
    markSent();
    const found = checkProject(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return save.reset();

    const info = toInfoPatch(stored, values);
    setFailed(info ? 'info' : 'roles');
    save.mutate(
      {
        // 바뀐 것만 보냄
        info,
        roles: isSame(values.roles, stored.roles) ? undefined : toRoleSaves(values.roles),
        // 기본 정보는 저장된 것으로 봐서, 역할 저장이 실패하면 다음에는 역할만 보냄
        onInfoSaved: () => {
          setStored((old) => ({ ...values, roles: old.roles }));
          setFailed('roles');
        },
      },
      { onSuccess: onSaved, onError: (e) => setErrors(fieldErrors(e)) },
    );
  };

  const saveError = save.error && Object.keys(fieldErrors(save.error)).length === 0 ? save.error : null;

  return (
    <div className="max-w-[1200px] space-y-4">
      {activeRun && <RunNotice key={activeRun.crawlRunId} run={activeRun} />}
      <form
        ref={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        <Card>
          <SectionTitle title="기본 정보" />
          <Field label="프로젝트명" required maxLength={100} value={values.name} onChange={(e) => change({ name: e.target.value })} error={errors.name} />
          <Field
            label="대상 URL"
            required
            maxLength={500}
            inputMode="url"
            value={values.targetBaseUrl}
            onChange={(e) => change({ targetBaseUrl: e.target.value })}
            error={errors.targetBaseUrl}
          />
          <ModeFields value={values.defaultRunMode} onChange={(defaultRunMode) => change({ defaultRunMode })} />
          {saveError && failed === 'info' && <SaveError part="info" error={saveError} />}
        </Card>
        <Card>
          <SectionTitle title="진단 범위" />
          <AreaField
            label="제외 범위 (선택)"
            placeholder="한 줄에 URL 또는 경로 하나"
            hint="적지 않은 곳은 모두 진단합니다. 제외 범위에는 요청을 보내지 않습니다. 끝에 *를 붙이면 그 아래 전부를 뺍니다. 저장, 수정, 삭제 요청을 보낼지는 위에서 고른 실행 모드로 정합니다"
            value={values.excluded}
            onChange={(e) => change({ excluded: e.target.value })}
            error={errors.excludedPaths}
          />
        </Card>
        <Card>
          <SectionTitle required title="역할 및 테스트 계정" note="권한이 높은 역할을 위에 놓아 주세요. 왼쪽 손잡이를 끌어 순서를 바꿉니다" />
          <RoleFields roles={values.roles} errors={errors} onChange={(next, field) => change({ roles: next }, field)} />
          {saveError && failed === 'roles' && <SaveError part="roles" error={saveError} />}
        </Card>
        {/* TODO: 권한 값 표 (3.6.9, 1/4부터 1/8 사이) */}
        {isSaved && !isChanged && (
          <Saved>{latest ? '저장했습니다. 바뀐 설정으로 보려면 구조 파악을 다시 하세요.' : '저장했습니다. 다음 구조 파악부터 적용됩니다.'}</Saved>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" disabled={!isChanged || save.isPending} onClick={cancel} className={OFF}>취소</Button>
          <Button type="submit" disabled={!isChanged || save.isPending} className={OFF}>{save.isPending ? '저장하는 중' : '저장'}</Button>
        </div>
      </form>
      <DeleteProject project={project} isRunning={!!activeRun} onDeleted={leave.allow} />
      {leave.isAsking && (
        <ConfirmDialog title="저장하지 않은 내용이 있습니다" confirmLabel="저장하지 않고 나가기" cancelLabel="계속 고치기" onConfirm={leave.proceed} onCancel={leave.stay}>
          <p className="text-ink">지금 나가면 바꾼 내용이 저장되지 않습니다.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

/** 저장을 나눠 보내는 두 부분. 기본 정보와 진단 범위(PROJ-004), 역할과 계정(PROJ-006) */
type Part = 'info' | 'roles';

/** 어느 칸이 틀렸는지 말할 수 없는 오류. 예: 이름 겹침, 서버 오류, 연결 끊김 */
function SaveError({ part, error }: { part: Part; error: Error }) {
  const known = error instanceof ApiError && error.status < 500;
  return (
    <p role="alert" className="font-medium text-danger">
      {part === 'info' ? '기본 정보를 저장하지 못했습니다.' : '계정을 저장하지 못했습니다.'} {known ? error.message : '잠시 후 다시 시도하세요.'}
    </p>
  );
}

/** 회색 바탕 위라 꺼진 버튼도 테두리가 보이게 함 */
const OFF = 'disabled:border-line! disabled:bg-surface!';

const Card = ({ children }: { children: ReactNode }) => <div className="space-y-[18px] rounded-lg border border-line bg-surface p-6">{children}</div>;

/** 대기 중이거나 도는 실행이 있을 때의 안내 (2.1.3). 3초마다 확인해서 끝나면 사라짐 */
function RunNotice({ run }: { run: CrawlRun }) {
  useCrawlRun(run, false);
  return (
    <p role="status" className="flex items-center gap-2.5 rounded-md bg-info-soft px-4 py-3 font-medium text-info">
      <Icon name="alert" />
      {run.status === 'QUEUED'
        ? '대기 중인 실행에는 로그인 ID, 비밀번호, 일회용 체크만 바로 적용되고, 나머지는 다음 실행부터 적용됩니다.'
        : '지금 도는 구조 파악에는 적용되지 않고, 다음 실행부터 적용됩니다.'}
    </p>
  );
}

/** 저장하지 않고 다른 화면으로 가려 할 때 한 번 확인함 (2.1.5) */
function useLeaveCheck(isChanged: boolean) {
  const isAllowed = useRef(false);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => isChanged && !isAllowed.current && currentLocation.pathname !== nextLocation.pathname);

  // 새로 고침과 탭 닫기는 브라우저의 확인창을 띄움
  useEffect(() => {
    if (!isChanged) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [isChanged]);

  return {
    isAsking: blocker.state === 'blocked',
    proceed: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
    /** 삭제한 뒤처럼 묻지 않고 나가야 할 때 먼저 부름 */
    allow: () => {
      isAllowed.current = true;
    },
  };
}