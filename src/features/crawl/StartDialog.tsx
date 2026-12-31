import { useState } from 'react';
import { ApiError } from '../../api/client';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Icon } from '../../components/Icon';
import { MODE_LABEL, type Project, type RunMode } from '../project/projectApi';
import { useStartCrawl } from './crawlApi';

const MODES: { value: RunMode; note: string }[] = [
  { value: 'SAFE', note: '조회 요청만 보냅니다' },
  { value: 'FULL', note: '저장, 수정, 삭제까지 보냅니다' },
];

/** 구조 파악 시작 확인창 (2.4.4). 구조 파악은 이 창에서만 시작함. again은 API 시각화에서 다시 탐색할 때 (4.5.2) */
export function StartDialog({ project, again, onClose }: { project: Project; again?: boolean; onClose: () => void }) {
  const { projectId, targetBaseUrl, excludedPaths } = project;
  const start = useStartCrawl(projectId);
  // 여기서 바꾼 모드는 이번 실행에만 쓰고 프로젝트에는 저장하지 않음
  const [mode, setMode] = useState(project.defaultRunMode);
  // 허락을 확인한 주소. 창이 열린 동안 대상 주소가 바뀌면 체크가 풀림
  const [allowedUrl, setAllowedUrl] = useState<string | null>(null);
  const allowed = allowedUrl === targetBaseUrl;

  // 다른 창에서 이미 시작했으면 창을 닫고 그 실행의 진행을 보여 줌
  const closeIfRunning = (error: Error) => {
    if (again && error instanceof ApiError && error.code === 'RUN_ALREADY_ACTIVE') onClose();
  };

  return (
    <ConfirmDialog
      title={again ? '다시 탐색할까요?' : '구조 파악을 시작할까요?'}
      confirmLabel={again ? '다시 탐색' : '시작'}
      confirmDisabled={!allowed}
      busy={start.isPending}
      onConfirm={() => start.mutate({ mode, confirmedTargetUrl: targetBaseUrl }, { onSuccess: onClose, onError: closeIfRunning })}
      onCancel={onClose}
    >
      <div className="space-y-[18px] pt-2.5 text-ink">
        <dl className="space-y-2.5 rounded-lg bg-soft px-4 py-3.5">
          <div>
            <dt className="text-note text-muted">대상 URL</dt>
            <dd className="mt-0.5 font-semibold break-all">{targetBaseUrl}</dd>
          </div>
          <div>
            <dt className="text-note text-muted">제외 범위</dt>
            <dd className="mt-0.5 max-h-28 overflow-y-auto font-medium break-all whitespace-pre-line">
              {excludedPaths.join('\n') || '없음. 모든 곳을 진단합니다.'}
            </dd>
          </div>
        </dl>
        <fieldset disabled={start.isPending}>
          <legend className="mb-1.5 text-note text-muted">실행 모드</legend>
          <div className="flex gap-2">
            {MODES.map(({ value, note }) => (
              <label
                key={value}
                className="flex flex-1 cursor-pointer gap-3 rounded-lg border border-line p-3 has-checked:border-brand has-checked:border-[1.5px] has-checked:bg-brand-soft"
              >
                <input type="radio" name="run-mode" checked={mode === value} onChange={() => setMode(value)} className="mt-0.5 size-[18px]! shrink-0" />
                <span>
                  <strong className="block font-semibold">{MODE_LABEL[value]}</strong>
                  <span className="mt-1 block text-note text-muted">{note}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {mode === 'FULL' && (
          <p className="flex items-center gap-2 rounded-md bg-danger-soft px-3 py-2.5 font-semibold text-danger inset-ring inset-ring-danger-line">
            <Icon name="warning" />
            대상 웹의 데이터가 실제로 바뀝니다.
          </p>
        )}
        {again && <p>끝날 때까지 이전 결과를 볼 수 있고, 붙여 둔 화면 이름은 그대로 남습니다.</p>}
        <label className="flex min-h-8 cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={allowed}
            disabled={start.isPending}
            onChange={(e) => setAllowedUrl(e.target.checked ? targetBaseUrl : null)}
            className="size-[18px]!"
          />
          진단을 허락받은 웹입니다
        </label>
        {start.isError && <p role="alert" className="font-medium text-danger">{errorText(start.error)}</p>}
      </div>
    </ConfirmDialog>
  );
}

/** 시작하지 못한 이유. 서버가 이유를 알려 준 400번대는 그 문구를 씀 */
function errorText(error: Error) {
  if (!(error instanceof ApiError) || error.status >= 500) return '구조 파악을 시작하지 못했습니다. 잠시 후 다시 시도하세요.';
  return error.code === 'TARGET_NOT_CONFIRMED' ? '대상 주소가 바뀌었습니다. 다시 확인해 주세요.' : error.message;
}
