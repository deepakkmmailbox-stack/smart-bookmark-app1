'use client'

import { createClient } from '@/lib/supabase/client'
import { useCallback, useState } from 'react'

export default function AuthButton({ signedIn }: { signedIn: boolean }) {
  const supabase = createClient()
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const signIn = useCallback(async () => {
    try {
      const origin = window.location.origin
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${origin}/auth/callback`
        }
      })
      if (error) setErrorMsg(error.message)
    } catch (e: any) {
      setErrorMsg(e?.message ?? 'Sign-in failed')
    }
  }, [supabase, setErrorMsg])

  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) setErrorMsg(error.message)
      else window.location.reload()
    } catch (e: any) {
      setErrorMsg(e?.message ?? 'Sign-out failed')
    }
  }, [supabase, setErrorMsg])

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={signedIn ? signOut : signIn}
        className="rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
      >
        {signedIn ? 'Sign out' : 'Continue with Google'}
      </button>
      {errorMsg && <span className="text-xs text-red-600">{errorMsg}</span>}
    </div>
  )
}
