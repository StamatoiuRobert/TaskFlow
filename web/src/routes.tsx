import { createBrowserRouter } from 'react-router'
import AppLayout from '@/components/layout/AppLayout'
import HomePage from '@/pages/HomePage'
import ProjectPage from '@/pages/ProjectPage'
import ProfilePage from '@/pages/ProfilePage'
import ChatPage from '@/pages/ChatPage'
import NotFoundPage from '@/pages/NotFoundPage'
import SignInPage from '@/pages/SignInPage'
import SignUpPage from '@/pages/SignUpPage'
import { requireAuth } from '@/lib/auth'
import AuthLayout from '@/components/layout/AuthLayout'

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: '/sign-up', element: <SignUpPage />},
      { path: '/sign-in', element: <SignInPage />}
    ]
  },
  {
    path: '/',
    element: <AppLayout />,
    loader: requireAuth,   // every child route requires a valid token
    children: [
      { index: true, element: <HomePage /> },
      { path: 'projects/:projectId', element: <ProjectPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'chat/:userId', element: <ChatPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
