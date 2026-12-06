'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Store, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export function AuthNavActions() {
  const router = useRouter()
  const supabase = createClient()
  const [status, setStatus] = useState<'loading' | 'guest' | 'user_no_store' | 'store_owner'>('loading')

  useEffect(() => {
    let isMounted = true

    async function checkSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!isMounted) return

      if (!user) {
        setStatus('guest')
        return
      }

      const { data: store } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle()

      if (!isMounted) return
      setStatus(store ? 'store_owner' : 'user_no_store')
    }

    checkSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setStatus('guest')
      } else {
        checkSession()
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [supabase])

  async function handleLogout() {
    await supabase.auth.signOut()
    setStatus('guest')
    router.refresh()
  }

  if (status === 'loading') {
    return <div className="h-9 w-32 animate-pulse rounded-lg bg-slate-100" />
  }

  if (status === 'store_owner') {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/mi-local"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Store className="h-4 w-4" />
          <span>Ir a tu local</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          title="Cerrar sesión"
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
    )
  }

  if (status === 'user_no_store') {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/mi-local"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Abrir mi local gratis
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          title="Cerrar sesión"
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      >
        Ingresar
      </Link>
      <Link
        href="/login"
        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
      >
        Abrir mi local gratis
      </Link>
    </div>
  )
}
