'use client'

import { useState } from 'react'
import { ShoppingBag, Check } from 'lucide-react'
import { useCart } from '@/context/CartContext'

export function AddToCartButton({
  productId,
  title,
  price,
  storeId,
  storeName,
  storeSlug,
}: {
  productId: string
  title: string
  price: number
  storeId: string
  storeName: string
  storeSlug: string
}) {
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)

  function handleAdd() {
    addItem({ productId, title, price, storeId, storeName, storeSlug })
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
        added
          ? 'bg-emerald-700 text-white'
          : 'bg-slate-900 text-white hover:bg-emerald-700'
      }`}
    >
      {added ? (
        <>
          <Check className="h-4 w-4" /> ¡Agregado a la bolsa!
        </>
      ) : (
        <>
          <ShoppingBag className="h-4 w-4" /> Agregar a mi bolsa
        </>
      )}
    </button>
  )
}
