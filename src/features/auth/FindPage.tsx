import { Link } from 'react-router-dom';
import { AuthCard, AuthTitle, bigButtonClass } from './AuthCard';

/** 아이디 찾기(1.1.4), 비밀번호 찾기(1.1.5)의 자리. T83에서 채움 */
export function FindPage({ title }: { title: string }) {
  return (
    <AuthCard>
      <AuthTitle title={title} note="준비 중입니다." />
      <Link to="/login" className={`${bigButtonClass} mt-[22px] border-line bg-surface hover:bg-soft`}>로그인하러 가기</Link>
    </AuthCard>
  );
}
