'use client';
export const dynamic = 'force-dynamic';

import { RegisterForm } from '@/components/auth/register-form'
import { Toaster } from '@/components/ui/sonner'

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <RegisterForm />
      <Toaster position="top-right" />
    </div>
  )
}
