import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { AuthAlert, AuthCard, AuthForm, AuthNotice, AuthTitle, bigButtonClass } from './AuthCard';
import { AuthField } from './AuthField';
import { useFindId, useSendResetLink } from './authApi';
import { checkEmail } from './signupRules';

/** 아이디 찾기(1.1.4)와 비밀번호 찾기(1.1.5). 결과는 메일로만 알리고, 화면은 가입 여부와 관계없이 같음 */

export function FindIdPage() {
  const findId = useFindId();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();

  if (findId.isSuccess) return <MailSent>가입된 이메일이면 아이디를 메일로 보냈습니다.</MailSent>;

  const submit = () => {
    const found = checkEmail(email);
    setError(found);
    if (found) return findId.reset();
    findId.mutate({ email: email.trim() }, { onError: (e) => setError(serverError(e, 'email')) });
  };

  return (
    <AuthCard>
      <AuthForm busy={findId.isPending} submit="아이디 받기" busyLabel="보내는 중" onSubmit={submit}>
        <AuthTitle title="아이디 찾기" note="가입할 때 쓴 이메일로 아이디를 보냅니다" />
        <EmailField value={email} error={error} onChange={(v) => { setEmail(v); setError(undefined); }} />
        {findId.isError && !serverError(findId.error, 'email') && <SendFailed />}
      </AuthForm>
      <p className="mt-[18px] text-center leading-5">
        <LoginLink />
      </p>
    </AuthCard>
  );
}

export function FindPasswordPage() {
  const sendLink = useSendResetLink();
  const [loginId, setLoginId] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<{ loginId?: string; email?: string }>({});

  if (sendLink.isSuccess) return <MailSent>입력한 정보가 맞으면 재설정 링크를 메일로 보냈습니다.</MailSent>;

  const submit = () => {
    const found = { loginId: loginId.trim() ? undefined : '아이디를 입력하세요', email: checkEmail(email) };
    setErrors(found);
    if (found.loginId || found.email) return sendLink.reset();
    sendLink.mutate(
      { loginId: loginId.trim(), email: email.trim() },
      { onError: (e) => setErrors({ loginId: serverError(e, 'loginId'), email: serverError(e, 'email') }) },
    );
  };

  return (
    <AuthCard>
      <AuthForm busy={sendLink.isPending} submit="재설정 링크 받기" busyLabel="보내는 중" onSubmit={submit}>
        <AuthTitle title="비밀번호 찾기" note="비밀번호를 다시 정하는 링크를 메일로 보냅니다" />
        <AuthField
          label="아이디"
          placeholder="아이디"
          autoComplete="username"
          autoCapitalize="none"
          value={loginId}
          error={errors.loginId}
          onChange={(v) => { setLoginId(v); setErrors((e) => ({ ...e, loginId: undefined })); }}
        />
        <EmailField value={email} error={errors.email} onChange={(v) => { setEmail(v); setErrors((e) => ({ ...e, email: undefined })); }} />
        {sendLink.isError && !serverError(sendLink.error, 'loginId') && !serverError(sendLink.error, 'email') && <SendFailed />}
      </AuthForm>
      <p className="mt-[18px] flex items-center justify-center gap-3 leading-5">
        <Link to="/find-id" className="hover:text-brand">아이디 찾기</Link>
        <span aria-hidden className="h-3 w-px bg-line" />
        <LoginLink />
      </p>
    </AuthCard>
  );
}

/** 서버가 그 칸이 틀렸다고 알려 준 문구 */
const serverError = (e: Error, field: string) => (e instanceof ApiError && e.field === field ? e.message : undefined);

const EmailField = (props: { value: string; error?: string; onChange: (value: string) => void }) => (
  <AuthField label="이메일" type="email" placeholder="name@example.com" autoComplete="email" {...props} />
);

const LoginLink = () => <Link to="/login" className="font-semibold text-brand">로그인</Link>;

const SendFailed = () => <AuthAlert title="요청을 처리하지 못했습니다" note="잠시 후 다시 시도하세요" />;

function MailSent({ children }: { children: ReactNode }) {
  return (
    <AuthCard>
      <AuthNotice icon="mail" title="메일을 확인해 주세요" note={<>{children}<br />메일이 없으면 스팸함도 확인해 주세요.</>} />
      <Link to="/login" className={`${bigButtonClass} mt-[22px] border-brand bg-brand text-on-brand hover:bg-brand-dark`}>로그인하러 가기</Link>
    </AuthCard>
  );
}
