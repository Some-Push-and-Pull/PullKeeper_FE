import { ApiError } from '../../api/client';
import { Icon } from '../../components/Icon';
import { SidebarSlot } from '../../layout/SidebarSlot';
import { useExport } from './viewApi';

/** 사이드바의 내보내기 메뉴 (4.5.1, 4.5.3). 고른 역할이나 거르기와 상관없이 모든 API를 받음 */
export function ExportMenu({ runId }: { runId: number }) {
  return (
    <SidebarSlot name="menu">
      <section aria-label="내보내기" className="pt-3">
        <p className="px-2.5 pb-1 text-xs text-muted">내보내기</p>
        <ExportButton label="API 목록" format="엑셀" file={useExport(runId, 'endpoints')} />
        <ExportButton label="Postman 파일" format="JSON" file={useExport(runId, 'postman')} />
      </section>
    </SidebarSlot>
  );
}

function ExportButton({ label, format, file }: { label: string; format: string; file: ReturnType<typeof useExport> }) {
  return (
    <>
      <button
        type="button"
        disabled={file.isPending}
        onClick={() => file.mutate()}
        className="flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-muted enabled:hover:bg-soft enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Icon name="download" size={17} />
        {label}
        <span className="ml-auto text-xs text-muted">{format}</span>
      </button>
      {file.isError && (
        <p role="alert" className="px-2.5 pt-1 text-xs text-danger">
          {file.error instanceof ApiError && file.error.status === 409
            ? file.error.message
            : '파일을 만들지 못했습니다. 잠시 후 다시 시도하세요.'}
        </p>
      )}
    </>
  );
}
