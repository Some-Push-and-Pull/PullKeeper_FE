import { Navigate, Outlet } from 'react-router-dom';
import { Failed, Loading } from '../../components/States';
import { useSession } from './authApi';

/** 로그인해야 볼 수 있는 화면을 감쌈. 로그인하지 않았으면 로그인 화면으로 보냄 (1.1.3) */
export const RequireAuth = () => <Gate signedIn otherwise="/login" />;

/** 로그인과 회원가입 화면을 감쌈. 이미 로그인했거나 방금 로그인했으면 프로젝트 화면으로 보냄 (1.1.1) */
export const GuestOnly = () => <Gate signedIn={false} otherwise="/projects" />;

/** 로그인 상태를 확인하는 동안에는 어느 화면도 먼저 보여 주지 않음 */
function Gate({ signedIn, otherwise }: { signedIn: boolean; otherwise: string }) {
  const session = useSession();

  if (session.isPending) return <div className="w-full p-6"><Loading /></div>;
  if (session.isError) {
    return <div className="w-full p-6"><Failed message="로그인 상태를 확인하지 못했습니다." onRetry={() => session.refetch()} /></div>;
  }
  return !!session.data === signedIn ? <Outlet /> : <Navigate to={otherwise} replace />;
}
