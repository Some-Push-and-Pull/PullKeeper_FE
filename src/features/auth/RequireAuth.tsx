import { Navigate, Outlet } from 'react-router-dom';
import { Failed, Loading } from '../../components/States';
import { useSession } from './authApi';

/** 로그인해야 볼 수 있는 화면을 감쌈. 로그인하지 않았으면 로그인 화면으로 보냄 (1.1.3) */
export function RequireAuth() {
  const session = useSession();

  if (session.isPending) return <main className="p-6"><Loading /></main>;
  if (session.isError) {
    return <main className="p-6"><Failed message="로그인 상태를 확인하지 못했습니다." onRetry={() => session.refetch()} /></main>;
  }
  return session.data ? <Outlet /> : <Navigate to="/login" replace />;
}
