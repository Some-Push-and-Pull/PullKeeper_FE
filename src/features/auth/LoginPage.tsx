import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { AuthAlert, AuthCard, AuthForm, AuthTitle } from './AuthCard';
import { AuthField } from './AuthField';
import { useLogin } from './authApi';

/** 로그인 (1.1.1). 성공하면 로그인 상태가 바뀌어 GuestOnly가 프로젝트 화면으로 보냄 */
export function LoginPage() {
  const login = useLogin();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ loginId?: string; password?: string }>({});
  const passwordRef = useRef<HTMLInputElement>(null);

  const wrong = login.error instanceof ApiError && login.error.status === 401;
  useEffect(() => {
    if (wrong) passwordRef.current?.focus();
  }, [wrong]);

  const submit = () => {
    const found = {
      loginId: loginId.trim() ? undefined : '아이디를 입력하세요',
      password: password ? undefined : '비밀번호를 입력하세요',
    };
    setErrors(found);
    if (found.loginId || found.password) return login.reset();
    login.mutate(
      { loginId, password },
      { onError: (e) => e instanceof ApiError && [401, 423].includes(e.status) && setPassword('') },
    );
  };

  return (
    <AuthCard tab="login">
      <AuthForm busy={login.isPending} submit="로그인" busyLabel="로그인 중" onSubmit={submit}>
        <AuthTitle title="로그인" note="아이디와 비밀번호를 입력하세요" />
        <AuthField
          label="아이디"
          placeholder="아이디"
          autoComplete="username"
          autoCapitalize="none"
          autoFocus
          value={loginId}
          error={errors.loginId}
          onChange={(v) => { setLoginId(v); setErrors((e) => ({ ...e, loginId: undefined })); }}
        />
        <AuthField
          ref={passwordRef}
          label="비밀번호"
          type="password"
          placeholder="비밀번호"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
        />
        {login.isError && <LoginError error={login.error} />}
      </AuthForm>
      <p className="mt-[18px] flex items-center justify-center gap-3 leading-5">
        <Link to="/find-id" className="hover:text-brand">아이디 찾기</Link>
        <span aria-hidden className="h-3 w-px bg-line" />
        <Link to="/find-password" className="hover:text-brand">비밀번호 찾기</Link>
      </p>
    </AuthCard>
  );
}

/** 없는 아이디와 틀린 비밀번호를 구분하지 않음 (1.1.2) */
function LoginError({ error }: { error: Error }) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 401) return <AuthAlert title="아이디 또는 비밀번호가 올바르지 않습니다" />;
  if (status === 423) return <AuthAlert icon="lock" title="계정이 잠겼습니다" note="15분 뒤에 다시 시도하세요" />;
  return <AuthAlert title="로그인하지 못했습니다" note="잠시 후 다시 시도하세요" />;
}
