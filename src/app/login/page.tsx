'use client';
export const dynamic = 'force-dynamic';

import { LoginForm } from '@/components/auth/login-form'
import { Toaster } from '@/components/ui/sonner'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <LoginForm />
      <Toaster position="top-right" />
    </div>
  )
}
