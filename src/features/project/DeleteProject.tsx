import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SectionTitle } from './FormParts';
import { useDeleteProject, type Project } from './projectApi';

interface Props {
  project: Project;
  /** 대기 중이거나 도는 구조 파악이 있으면 삭제할 수 없음 */
  isRunning: boolean;
  /** 삭제한 뒤 목록으로 가기 직전에 부름. 저장하지 않은 내용을 묻지 않게 하는 데 씀 */
  onDeleted: () => void;
}

/** 프로젝트 삭제 (2.1.4, PROJ-005). 설정 페이지의 맨 아래에 둠 */
export function DeleteProject({ project, isRunning, onDeleted }: Props) {
  const navigate = useNavigate();
  const remove = useDeleteProject(project.projectId);
  const [asking, setAsking] = useState(false);

  const confirm = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        onDeleted();
        // 뒤로 가기로 지운 프로젝트에 돌아오지 않게 주소를 바꿔 넣음
        navigate('/projects', { replace: true });
      },
    });

  const close = () => {
    setAsking(false);
    remove.reset();
  };

  return (
    <section className="flex flex-wrap items-center gap-4 rounded-lg border border-danger-line bg-surface px-6 py-5">
      <div className="flex-[1_1_320px]">
        <SectionTitle
          title="프로젝트 삭제"
          note={isRunning ? '구조 파악이 대기 중이거나 도는 중이라 지금은 삭제할 수 없습니다. 끝난 뒤에 삭제하세요' : '실행 결과도 함께 지워지고 되돌릴 수 없습니다. 구조 파악이 도는 중에는 삭제할 수 없습니다'}
        />
      </div>
      <Button variant="secondary" disabled={isRunning} onClick={() => setAsking(true)} className="disabled:border-line! enabled:border-danger-line! enabled:text-danger!">프로젝트 삭제</Button>
      {asking && (
        <ConfirmDialog title="프로젝트를 삭제할까요?" confirmLabel="삭제" variant="danger" busy={remove.isPending} confirmDisabled={isRunning} onConfirm={confirm} onCancel={close}>
          <div className="space-y-4 pt-2">
            <p className="rounded-md border border-line px-4 py-3.5 font-semibold break-all text-ink">{project.name}</p>
            <p className="font-medium text-danger">실행 결과도 함께 지워집니다. 되돌릴 수 없습니다.</p>
            {remove.isError && <p role="alert" className="font-medium text-danger">{errorText(remove.error)}</p>}
          </div>
        </ConfirmDialog>
      )}
    </section>
  );
}

/** 409는 실행 중이라 거절된 것이라 서버가 알려 준 이유를 그대로 보여 줌 */
const errorText = (error: Error) =>
  error instanceof ApiError && error.status === 409 ? error.message : '프로젝트를 삭제하지 못했습니다. 잠시 후 다시 시도하세요.';