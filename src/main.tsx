import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { ApiError, setMemberChangedHandler, setSessionLostHandler } from './api/client';
import { AuthLayout } from './features/auth/AuthLayout';
import { clearSession } from './features/auth/authApi';
import { FindIdPage, FindPasswordPage } from './features/auth/FindPage';
import { LoginPage } from './features/auth/LoginPage';
import { GuestOnly, RequireAuth } from './features/auth/RequireAuth';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { SignupPage } from './features/auth/SignupPage';
import { CrawlPage } from './features/crawl/CrawlPage';
import { DashboardPage } from './features/project/DashboardPage';
import { ProjectLayout } from './features/project/ProjectLayout';
import { ProjectListPage } from './features/project/ProjectListPage';
import { ProjectNewPage } from './features/project/ProjectNewPage';
import { SettingsPage } from './features/project/SettingsPage';
import { MapPage } from './features/view/MapPage';
import { AppLayout } from './layout/AppLayout';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    // 400번대는 다시 불러도 결과가 같다. 서버 오류와 끊김만 한 번 더 부른다
    queries: { retry: (count, e) => !(e instanceof ApiError && e.status < 500) && count < 1 },
  },
});

setSessionLostHandler(() => clearSession(queryClient));
// 이전 회원의 데이터와 쓰던 내용이 남지 않게 화면을 통째로 새로 엶
setMemberChangedHandler(() => window.location.replace('/projects'));

// 주소는 개발 명세서 C.8과 같다
const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignupPage /> },
        ],
      },
      { path: '/find-id', element: <FindIdPage /> },
      { path: '/find-password', element: <FindPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/projects', element: <ProjectListPage /> },
          { path: '/projects/new', element: <ProjectNewPage /> },
          {
            path: '/projects/:projectId',
            element: <ProjectLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'crawl', element: <CrawlPage /> },
              { path: 'map', element: <MapPage /> },
              { path: 'settings', element: <SettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/projects" replace /> },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
