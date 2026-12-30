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
  // 겹친 이름(409)만 서버의 문구를 보여 줌
  const error = save.error && (save.error instanceof ApiError && save.error.status === 409 ? save.error.message : '이름을 저장하지 못했습니다.');

  return (
    <form
      onSubmit={onSubmit}
      // 한글을 조합하는 중에 누른 Esc는 글자 취소라 닫지 않음
      onKeyDown={(e) => e.key === 'Escape' && !e.nativeEvent.isComposing && onClose()}
      className="flex flex-col gap-2 rounded-md bg-soft p-3.5 text-note"
    >
      <label htmlFor="screen-name" className="font-semibold">화면 이름</label>
      <div className="flex flex-wrap gap-2">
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
          className={`${inputClass(!!error)} h-9 w-auto! min-w-0 flex-[1_1_200px] text-sm`}
        />
        <Button type="submit" disabled={save.isPending}>저장</Button>
        <Button variant="secondary" onClick={onClose}>취소</Button>
        {screen.name && <Button variant="secondary" disabled={save.isPending} onClick={() => send('')}>이름 지우기</Button>}
      </div>
      {error && <p role="alert" className="font-medium text-danger">{error}</p>}
      <p id="screen-name-note" className="text-muted">40자까지 적을 수 있습니다. 비워 두면 주소로 보입니다.</p>
    </form>
  );
}
