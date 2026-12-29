import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { AuthAlert, AuthCard, AuthForm, AuthNotice, AuthTitle, bigButtonClass } from './AuthCard';
import { AuthField } from './AuthField';
import { useResetPassword } from './authApi';
import { checkPassword, type SignupErrors } from './signupRules';

/** 메일 링크(/reset-password#token=토큰)로 여는 새 비밀번호 화면 (1.1.5). 로그인한 상태에서도 열림 */
export function ResetPasswordPage() {
  const { hash, state } = useLocation();
  const navigate = useNavigate();
  const fromLink = /^#token=(.+)$/.exec(hash)?.[1];
  const token = fromLink ?? state?.token;

  // 토큰을 주소창에서 지움. 새로 고침해도 이어서 쓰도록 이 방문 기록의 상태에만 남김
  useEffect(() => {
    if (fromLink) navigate('/reset-password', { replace: true, state: { token: fromLink } });
  }, [fromLink, navigate]);

  // 같은 탭에서 새 링크를 열면 앞 링크의 오류와 입력값을 비움
  return token ? <ResetForm key={token} token={token} /> : <DeadLink />;
}

function ResetForm({ token }: { token: string }) {
  const reset = useResetPassword();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState<SignupErrors>({});

  if (reset.error instanceof ApiError && reset.error.code === 'INVALID_TOKEN') return <DeadLink />;

  const bind = (name: 'password' | 'confirm') => ({
    type: 'password',
    autoComplete: 'new-password',
    value: form[name],
    error: errors[name],
    onChange: (value: string) => {
      setForm((f) => ({ ...f, [name]: value }));
      setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  const submit = () => {
    const found = checkPassword(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return reset.reset();
    reset.mutate(
      { token, newPassword: form.password },
      {
        // 뒤로 가기로 이미 쓴 링크에 돌아오지 않게 주소를 바꿔 넣음
        onSuccess: () => navigate('/login', { replace: true }),
        onError: (e) => setErrors({ password: passwordError(e) }),
      },
    );
  };

  return (
    <AuthCard>
      <AuthForm busy={reset.isPending} submit="비밀번호 바꾸기" busyLabel="바꾸는 중" onSubmit={submit}>
        <AuthTitle title="새 비밀번호 정하기" note="바꾸고 나면 새 비밀번호로 다시 로그인합니다" />
        <AuthField label="새 비밀번호" placeholder="새 비밀번호" hint="영문, 숫자, 특수문자 중 2종 이상을 섞어 8자 이상" {...bind('password')} />
        <AuthField label="새 비밀번호 확인" placeholder="새 비밀번호를 한 번 더 입력" {...bind('confirm')} />
        {reset.isError && !passwordError(reset.error) && <AuthAlert title="비밀번호를 바꾸지 못했습니다" note="잠시 후 다시 시도하세요" />}
      </AuthForm>
    </AuthCard>
  );
}

const passwordError = (e: Error) => (e instanceof ApiError && e.field === 'newPassword' ? e.message : undefined);

/** 30분이 지났거나 이미 썼거나 토큰이 없는 링크. 셋을 구분하지 않음 */
function DeadLink() {
  return (
    <AuthCard>
      <AuthNotice icon="linkOff" muted title={<>링크가 만료되었거나<br />이미 쓴 링크입니다</>} />
      <Link to="/find-password" className={`${bigButtonClass} mt-[22px] border-brand bg-brand text-on-brand hover:bg-brand-dark`}>비밀번호 찾기 다시 하기</Link>
    </AuthCard>
  );
}
