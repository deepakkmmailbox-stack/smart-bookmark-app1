import { createClient } from '@/lib/supabase/server'
import AuthButton from '@/components/AuthButton'
import Bookmarks from '@/components/Bookmarks'

export default async function Home() {
  const supabase = createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()

  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="text-sm text-zinc-600">
          {user ? `Signed in as ${user.email ?? 'Google user'}` : 'Not signed in'}
        </div>
        <AuthButton signedIn={!!user} />
      </div>
      {!user ? (
        <div className="rounded border border-zinc-200 p-6 text-sm">
          Sign in with Google to save private bookmarks that sync in real-time.
        </div>
      ) : (
        <Bookmarks userId={user.id} />
      )}
    </main>
  )
}
