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
const isGoodPassword = (value: string) =>
  /^[!-~]{8,64}$/.test(value) && KINDS.filter((kind) => kind.test(value)).length >= 2;

const isEmail = (value: string) => value.length <= 255 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);

/** 틀렸으면 이유를 돌려줌. 회원가입, 아이디 찾기, 비밀번호 찾기에서 씀 */
export function checkEmail(email: string): string | undefined {
  if (!email.trim()) return '이메일을 입력하세요';
  return isEmail(email.trim()) ? undefined : '이메일 형식이 올바르지 않습니다';
}

/** 비밀번호와 확인의 틀린 칸. 회원가입과 새 비밀번호 정하기에서 씀 */
export function checkPassword({ password, confirm }: Pick<SignupForm, 'password' | 'confirm'>): SignupErrors {
  const errors: SignupErrors = {};
  if (!password) errors.password = '비밀번호를 입력하세요';
  else if (!isGoodPassword(password)) errors.password = '비밀번호 규칙에 맞지 않습니다';

  if (!confirm) errors.confirm = '비밀번호를 한 번 더 입력하세요';
  else if (password !== confirm) errors.confirm = '비밀번호가 일치하지 않습니다';
  return errors;
}

/** 틀린 칸만 담아 돌려줌 */
export function checkSignup({ loginId, email, password, confirm }: SignupForm): SignupErrors {
  const errors = checkPassword({ password, confirm });
  if (!loginId) errors.loginId = '아이디를 입력하세요';
  else if (!/^[a-z0-9_]{4,20}$/.test(loginId)) errors.loginId = '아이디 규칙에 맞지 않습니다';

  const wrongEmail = checkEmail(email);
  if (wrongEmail) errors.email = wrongEmail;
  return errors;
}
