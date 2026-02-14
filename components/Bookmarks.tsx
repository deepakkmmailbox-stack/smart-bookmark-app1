'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Bookmark } from '@/types'
import Link from 'next/link'

export default function Bookmarks({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), [])
  const [items, setItems] = useState<Bookmark[]>([])
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    ;(async () => {
      const { data, error } = await supabase
        .from('bookmarks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (!active) return
      if (error) {
        console.error(error)
        return
      }
      setItems(data as Bookmark[])
    })()
    const channel = supabase
      .channel('public:bookmarks')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookmarks',
          filter: `user_id=eq.${userId}`
        },
        payload => {
          setItems(prev => {
            if (payload.eventType === 'INSERT') {
              return [payload.new as Bookmark, ...prev]
            }
            if (payload.eventType === 'DELETE') {
              return prev.filter(b => b.id !== (payload.old as any).id)
            }
            if (payload.eventType === 'UPDATE') {
              const next = prev.map(b =>
                b.id === (payload.new as any).id ? (payload.new as Bookmark) : b
              )
              return next
            }
            return prev
          })
        }
      )
      .subscribe()
    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [supabase, userId])

  async function addBookmark(e: React.FormEvent) {
    e.preventDefault()
    if (!title || !url) return
    setLoading(true)
    try {
      const normalizedUrl = url.startsWith('http') ? url : `https://${url}`
      const {
        data: { user }
      } = await supabase.auth.getUser()
      const { error } = await supabase
        .from('bookmarks')
        .insert({
          title,
          url: normalizedUrl,
          user_id: user?.id
        })
      if (error) {
        console.error(error)
        setErrorMsg(error.message)
        return
      }
      setErrorMsg(null)
      setTitle('')
      setUrl('')
    } finally {
      setLoading(false)
    }
  }

  async function removeBookmark(id: string) {
    const { error } = await supabase.from('bookmarks').delete().eq('id', id)
    if (error) {
      console.error(error)
      setErrorMsg(error.message)
      return
    }
    setErrorMsg(null)
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}
      <form onSubmit={addBookmark} className="flex gap-2">
        <input
          className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
          placeholder="Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
        />
        <input
          className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm"
          placeholder="https://example.com"
          value={url}
          onChange={e => setUrl(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          Add
        </button>
      </form>
      <ul className="divide-y divide-zinc-200 rounded border border-zinc-200">
        {items.length === 0 && (
          <li className="p-4 text-sm text-zinc-500">No bookmarks yet</li>
        )}
        {items.map(b => (
          <li key={b.id} className="flex items-center justify-between p-4">
            <div className="min-w-0">
              <div className="truncate font-medium">{b.title}</div>
              <Link
                href={b.url}
                target="_blank"
                className="truncate text-sm text-indigo-700 hover:underline"
              >
                {b.url}
              </Link>
            </div>
            <button
              onClick={() => removeBookmark(b.id)}
              className="rounded border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
