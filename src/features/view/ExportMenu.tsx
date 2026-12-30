import { ApiError } from '../../api/client';
import { Icon } from '../../components/Icon';
import { SidebarSlot } from '../../layout/SidebarSlot';
import { usePostmanExport } from './viewApi';

/** 사이드바의 내보내기 메뉴 (4.5.3) */
export function ExportMenu({ runId }: { runId: number }) {
  const postman = usePostmanExport(runId);

  return (
    <SidebarSlot name="menu">
      <section aria-label="내보내기" className="pt-3">
        <p className="px-2.5 pb-1 text-xs text-muted">내보내기</p>
        <button
          type="button"
          disabled={postman.isPending}
          onClick={() => postman.mutate()}
          className="flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-muted enabled:hover:bg-soft enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="download" size={17} />
          Postman 파일
          <span className="ml-auto text-xs text-muted">JSON</span>
        </button>
        {postman.isError && (
          <p role="alert" className="px-2.5 pt-1 text-xs text-danger">
            {postman.error instanceof ApiError && postman.error.status === 409
              ? postman.error.message
              : '파일을 만들지 못했습니다. 잠시 후 다시 시도하세요.'}
          </p>
        )}
      </section>
    </SidebarSlot>
  );
}
