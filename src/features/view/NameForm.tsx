import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { inputClass } from '../../components/Field';
import { useSaveLabel, type ScreenSummary } from './viewApi';

/** 화면 이름 입력칸 (4.1.5). 비워 두고 저장하면 이름을 지움 */
export function NameForm({ runId, screen, onClose }: { runId: number; screen: ScreenSummary; onClose: () => void }) {
  const { projectId = '' } = useParams();
  const [name, setName] = useState(screen.name ?? '');
  const save = useSaveLabel(projectId, runId);

  const send = (next: string) => save.mutate({ routeTemplate: screen.routeTemplate, name: next.trim() }, { onSuccess: onClose });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(name);
  };
  const error = save.error && (save.error instanceof ApiError ? save.error.message : '저장하지 못했습니다. 잠시 후 다시 시도하세요.');

  return (
    <form
      onSubmit={onSubmit}
      // 한글을 조합하는 중에 누른 Esc는 글자 취소라 닫지 않음
      onKeyDown={(e) => e.key === 'Escape' && !e.nativeEvent.isComposing && onClose()}
      // 상세가 좁으면 제목 아래로 내려감
      className="order-last flex min-w-0 basis-full flex-col gap-1 text-note @min-[600px]:order-none @min-[600px]:ml-auto @min-[600px]:shrink-0 @min-[600px]:basis-[350px]"
    >
      <label htmlFor="screen-name" className="sr-only">화면 이름</label>
      <div className="flex gap-2">
        <input
          id="screen-name"
          autoFocus
          maxLength={40}
          placeholder="예: 문서 보기"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            save.reset();
          }}
          aria-invalid={!!error}
          aria-describedby="screen-name-note"
          className={`${inputClass(!!error)} h-9 w-auto! min-w-0 flex-1 text-sm`}
        />
        <Button type="submit" disabled={save.isPending}>저장</Button>
        <Button variant="secondary" onClick={onClose}>취소</Button>
      </div>
      <div className="flex justify-between gap-2 text-xs">
        {error ? (
          <p id="screen-name-note" role="alert" className="font-medium text-danger">{error}</p>
        ) : (
          <p id="screen-name-note" className="text-muted">40자까지 적을 수 있습니다. 비워 두면 주소로 보입니다.</p>
        )}
        {screen.name && <button type="button" disabled={save.isPending} onClick={() => send('')} className="shrink-0 text-muted underline hover:text-brand">이름 지우기</button>}
      </div>
    </form>
  );
}
