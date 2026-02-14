import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next({ request: { headers: req.headers } })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (key: string) => req.cookies.get(key)?.value,
        set: (key: string, value: string, options: CookieOptions) => {
          res.cookies.set({ name: key, value, ...options })
        },
        remove: (key: string, options: CookieOptions) => {
          res.cookies.set({ name: key, value: '', ...options })
        }
      }
    }
  )

  await supabase.auth.getUser()
  return res
}

export const config = {
  matcher: ['/((?!_next|.*\\..*).*)']
}
