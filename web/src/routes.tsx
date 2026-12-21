import { createBrowserRouter } from 'react-router'
import AppLayout from '@/components/layout/AppLayout'
import HomePage from '@/pages/HomePage'
import NotFoundPage from '@/pages/NotFoundPage'
import SignInPage from '@/pages/SignInPage'
import SignUpPage from '@/pages/SignUpPage'
import { requireAuth } from '@/lib/auth'

export const router = createBrowserRouter([
  { path: '/sign-in', element: <SignInPage /> },
  { path: '/sign-up', element: <SignUpPage />},
  {
    path: '/',
    element: <AppLayout />,
    loader: requireAuth,   // every child route requires a valid token
    children: [
      { index: true, element: <HomePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
