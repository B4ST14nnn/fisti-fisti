'use client'

import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { useCart } from '@/context/CartContext'

export function CartNavButton() {
  const { totalItems } = useCart()

  return (
    <Link
      href="/bolsa"
      className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
    >
      <ShoppingBag className="h-4 w-4 text-emerald-700" />
      <span>Mi bolsa</span>
      {totalItems > 0 && (
        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
          {totalItems}
        </span>
      )}
    </Link>
  )
}
