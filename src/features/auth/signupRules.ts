/** 가입 정보 규칙 (1.2.1, 1.2.3). 서버도 같은 규칙으로 다시 검사함 */

export interface SignupForm {
  loginId: string;
  email: string;
  password: string;
  confirm: string;
}

export type SignupErrors = Partial<Record<keyof SignupForm, string>>;

const KINDS = [/[A-Za-z]/, /[0-9]/, /[^A-Za-z0-9]/];

/** 공백과 한글을 뺀 영문, 숫자, 특수문자 8~64자이고 2종 이상 */
export const isGoodPassword = (value: string) =>
  /^[!-~]{8,64}$/.test(value) && KINDS.filter((kind) => kind.test(value)).length >= 2;

export const isEmail = (value: string) => value.length <= 255 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

/** 틀린 칸만 담아 돌려줌 */
export function checkSignup({ loginId, email, password, confirm }: SignupForm): SignupErrors {
  const errors: SignupErrors = {};
  if (!loginId) errors.loginId = '아이디를 입력하세요';
  else if (!/^[a-z0-9_]{4,20}$/.test(loginId)) errors.loginId = '아이디 규칙에 맞지 않습니다';

  if (!email.trim()) errors.email = '이메일을 입력하세요';
  else if (!isEmail(email.trim())) errors.email = '이메일 형식이 올바르지 않습니다';

  if (!password) errors.password = '비밀번호를 입력하세요';
  else if (!isGoodPassword(password)) errors.password = '비밀번호 규칙에 맞지 않습니다';

  if (!confirm) errors.confirm = '비밀번호를 한 번 더 입력하세요';
  else if (password !== confirm) errors.confirm = '비밀번호가 일치하지 않습니다';
  return errors;
}
