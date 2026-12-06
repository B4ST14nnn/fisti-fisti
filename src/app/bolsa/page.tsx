'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ShoppingBag, Store, Trash2, CheckCircle2, ShieldCheck } from 'lucide-react'
import { useCart, CartItem } from '@/context/CartContext'
import { createClient } from '@/lib/supabase/client'

export default function BolsaPage() {
  const router = useRouter()
  const supabase = createClient()
  const { items, updateQuantity, removeItem, clearCart, totalAmount } = useCart()
  const [processing, setProcessing] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null)

  // Agrupar productos por cada local del mall
  const groupedByStore = items.reduce<Record<string, { storeName: string; storeSlug: string; items: CartItem[]; subtotal: number }>>(
    (acc, item) => {
      if (!acc[item.storeId]) {
        acc[item.storeId] = {
          storeName: item.storeName,
          storeSlug: item.storeSlug,
          items: [],
          subtotal: 0,
        }
      }
      acc[item.storeId].items.push(item)
      acc[item.storeId].subtotal += item.price * item.quantity
      return acc
    },
    {}
  )

  async function handleCheckout() {
    setProcessing(true)
    setErrorMsg(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setProcessing(false)
      router.push('/login')
      return
    }

    // 1. Crear la orden general del comprador
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        buyer_id: user.id,
        total_amount: totalAmount,
        status: 'paid',
      })
      .select('id')
      .single()

    if (orderError || !order) {
      setProcessing(false)
      setErrorMsg(`No se pudo registrar la orden: ${orderError?.message}`)
      return
    }

    // 2. Dividir en sub-órdenes para cada local participante
    const subOrdersPayload = Object.entries(groupedByStore).map(([storeId, group]) => ({
      order_id: order.id,
      store_id: storeId,
      subtotal: group.subtotal,
      platform_fee: 0, // Impulso inicial 0% comisión
      fulfillment_status: 'preparing',
    }))

    const { error: subError } = await supabase.from('sub_orders').insert(subOrdersPayload)

    setProcessing(false)

    if (subError) {
      setErrorMsg(`Orden creada, pero falló el reparto por local: ${subError.message}`)
      return
    }

    clearCart()
    setCompletedOrderId(order.id)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" /> Seguir recorriendo la Plaza
          </Link>
          <span className="text-sm font-bold text-emerald-700">Fisti Fisti</span>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="mb-8 flex items-center gap-3">
          <ShoppingBag className="h-7 w-7 text-emerald-700" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Tu Bolsa Unificada</h1>
            <p className="text-sm text-slate-600">
              Compra en distintos locales de la plaza en un solo pedido directo
            </p>
          </div>
        </div>

        {completedOrderId ? (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-3 text-xl font-bold text-emerald-950">
              ¡Pedido confirmado en Fisti Fisti!
            </h2>
            <p className="mt-2 text-sm text-emerald-900">
              Tu compra quedó registrada con el código <strong>{completedOrderId.slice(0, 8)}</strong> y
              ya fue enviada a cada creador para su preparación.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Volver a la Plaza
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600">Tu bolsa está vacía por ahora.</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Explorar locales y productos
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {Object.entries(groupedByStore).map(([storeId, group]) => (
                <section
                  key={storeId}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                    <Link
                      href={`/${group.storeSlug}`}
                      className="flex items-center gap-2 font-bold text-emerald-800 hover:underline"
                    >
                      <Store className="h-4 w-4" />
                      {group.storeName}
                    </Link>
                    <span className="text-xs font-medium text-slate-500">
                      Subtotal local: ${group.subtotal.toLocaleString('es-CL')}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {group.items.map((item) => (
                      <div key={item.productId} className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          <p className="text-xs text-slate-500">
                            ${item.price.toLocaleString('es-CL')} c/u
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="h-7 w-7 rounded-lg border border-slate-300 text-sm font-bold hover:bg-slate-100"
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            className="h-7 w-7 rounded-lg border border-slate-300 text-sm font-bold hover:bg-slate-100"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="ml-2 text-slate-400 hover:text-red-600"
                            title="Quitar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Resumen de compra</h2>
              <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Locales incluidos:</span>
                  <span>{Object.keys(groupedByStore).length}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Comisión al comprador:</span>
                  <span className="font-medium text-emerald-700">$0</span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-semibold text-slate-700">Total a pagar:</span>
                <span className="text-2xl font-extrabold text-slate-900">
                  ${totalAmount.toLocaleString('es-CL')}
                </span>
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                Pago directo garantizado a creadores verificados.
              </p>

              {errorMsg && (
                <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{errorMsg}</p>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={handleCheckout}
                className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {processing ? 'Registrando pedido...' : 'Confirmar compra en la Plaza'}
              </button>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}
