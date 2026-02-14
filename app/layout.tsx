import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Smart Bookmark App',
  description: 'Private, realtime bookmarks with Supabase + Next.js'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-zinc-900 antialiased">
        <div className="mx-auto max-w-2xl p-6">
          <header className="mb-6 flex items-center justify-between">
            <h1 className="text-xl font-semibold">Smart Bookmark App</h1>
          </header>
          {children}
        </div>
      </body>
    </html>
  )
}
