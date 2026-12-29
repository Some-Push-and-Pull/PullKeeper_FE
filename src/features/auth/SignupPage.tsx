import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Icon } from '../../components/Icon';
import { AuthAlert, AuthCard, AuthForm, AuthTitle, bigButtonClass } from './AuthCard';
import { AuthField } from './AuthField';
import { useSignup } from './authApi';
import { checkSignup, type SignupErrors, type SignupForm } from './signupRules';

/** 회원가입 (1.2.2) */
export function SignupPage() {
  const signup = useSignup();
  const [form, setForm] = useState<SignupForm>({ loginId: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<SignupErrors>({});

  if (signup.isSuccess) return <SignupDone />;

  const bind = (name: keyof SignupForm) => ({
    value: form[name],
    error: errors[name],
    onChange: (value: string) => {
      setForm((f) => ({ ...f, [name]: value }));
      setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  const submit = () => {
    const found = checkSignup(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return signup.reset();
    signup.mutate({ loginId: form.loginId, email: form.email.trim(), password: form.password }, { onError: (e) => setErrors(serverErrors(e)) });
  };

  return (
    <AuthCard tab="signup" compact>
      <AuthForm busy={signup.isPending} submit="가입하기" busyLabel="가입하는 중" onSubmit={submit}>
        <AuthTitle title="회원가입" note="아이디, 이메일, 비밀번호를 입력하세요" />
        <AuthField label="아이디" placeholder="아이디" autoComplete="username" autoCapitalize="none" hint="영문 소문자, 숫자, 밑줄로 4~20자" {...bind('loginId')} />
        <AuthField label="이메일" type="email" placeholder="name@example.com" autoComplete="email" hint="아이디와 비밀번호를 찾을 때 씁니다. 정확히 적어 주세요." {...bind('email')} />
        <AuthField label="비밀번호" type="password" placeholder="비밀번호" autoComplete="new-password" hint="영문, 숫자, 특수문자 중 2종 이상을 섞어 8자 이상" {...bind('password')} />
        <AuthField label="비밀번호 확인" type="password" placeholder="비밀번호를 한 번 더 입력" autoComplete="new-password" {...bind('confirm')} />
        {signup.isError && Object.keys(serverErrors(signup.error)).length === 0 && <AuthAlert title="가입하지 못했습니다" note="잠시 후 다시 시도하세요" />}
      </AuthForm>
      <p className="mt-3.5 text-center leading-5 text-muted">
        이미 계정이 있으신가요? <Link to="/login" className="ml-1 font-semibold text-brand">로그인</Link>
      </p>
    </AuthCard>
  );
}

/** 서버가 알려 준 칸 아래에 보여 줄 문구. 어느 칸인지 모르는 오류면 빈 값 */
function serverErrors(e: Error): SignupErrors {
  if (!(e instanceof ApiError)) return {};
  if (e.code === 'LOGIN_ID_DUPLICATED') return { loginId: '이미 쓰는 아이디입니다' };
  if (e.field === 'loginId' || e.field === 'email' || e.field === 'password') return { [e.field]: e.message };
  return {};
}

/** 이미 가입된 이메일이어도 똑같이 보여 줌. 다르면 가입 여부가 드러남 (1.2.2) */
function SignupDone() {
  return (
    <AuthCard>
      <span className="mb-[18px] flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon name="check" size={20} stroke={2} />
      </span>
      <div role="status">
        <AuthTitle title="가입 신청을 처리했습니다" note="가입한 아이디로 로그인해 주세요." />
      </div>
      <Link to="/login" className={`${bigButtonClass} mt-[22px] border-brand bg-brand text-on-brand hover:bg-brand-dark`}>로그인하러 가기</Link>
      <Link to="/find-id" className={`${bigButtonClass} mt-2 border-line bg-surface hover:bg-soft`}>아이디 찾기</Link>
    </AuthCard>
  );
}
