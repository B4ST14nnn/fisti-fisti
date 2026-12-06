'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Store,
  CheckCircle2,
  Hammer,
  LogOut,
  Package,
  ExternalLink,
  ShieldCheck,
  PlusCircle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { FairPriceCalculator, CalculatedPriceData } from '@/components/FairPriceCalculator'

type StoreRecord = {
  id: string
  name: string
  slug: string
  bio: string | null
  category: string
  verification_status: string
}

type ProductRecord = {
  id: string
  title: string
  price: number
  production_type: 'in_stock' | 'made_to_order'
  fair_price_verified: boolean
}

type SubOrderRecord = {
  id: string
  order_id: string
  subtotal: number
  fulfillment_status: 'preparing' | 'shipped' | 'delivered'
  orders: { created_at: string } | { created_at: string }[] | null
}

function createSlug(text: string) {
  const base = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  const suffix = Math.floor(100 + Math.random() * 900)
  return `${base || 'local'}-${suffix}`
}

export default function MiLocalPage() {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [myStore, setMyStore] = useState<StoreRecord | null>(null)
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [subOrders, setSubOrders] = useState<SubOrderRecord[]>([])

  // Estados para crear local nuevo (si aún no tiene)
  const [storeName, setStoreName] = useState('')
  const [bio, setBio] = useState('')
  const [category, setCategory] = useState('Artesanía y Manualidades')
  const [isDirectCreator, setIsDirectCreator] = useState(true)

  // Estados para publicar producto (nuevo o adicional)
  const [productTitle, setProductTitle] = useState('')
  const [productionType, setProductionType] = useState<'made_to_order' | 'in_stock'>('made_to_order')
  const [priceData, setPriceData] = useState<CalculatedPriceData | null>(null)

  const [saving, setSaving] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const loadDashboard = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    setUserEmail(user.email ?? 'Emprendedor')

    const { data: store } = await supabase
      .from('stores')
      .select('id, name, slug, bio, category, verification_status')
      .eq('owner_id', user.id)
      .limit(1)
      .maybeSingle()

    if (store) {
      setMyStore(store as StoreRecord)

      const [{ data: storeProducts }, { data: storeOrders }] = await Promise.all([
        supabase
          .from('products')
          .select('id, title, price, production_type, fair_price_verified')
          .eq('store_id', store.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('sub_orders')
          .select('id, order_id, subtotal, fulfillment_status, orders(created_at)')
          .eq('store_id', store.id),
      ])

      if (storeProducts) setProducts(storeProducts as ProductRecord[])
      if (storeOrders) setSubOrders(storeOrders as SubOrderRecord[])
    }

    setLoading(false)
  }, [router, supabase])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  // Crear local + primer producto (solo usuarios nuevos sin tienda)
  async function handleCreateStoreAndProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!storeName.trim() || !productTitle.trim() || !priceData) {
      setFeedback({
        type: 'err',
        text: 'Completa el nombre de tu local, el producto y presiona "Usar este precio" en la calculadora.',
      })
      return
    }

    setSaving(true)
    setFeedback(null)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const slug = createSlug(storeName)

    const { data: newStore, error: storeError } = await supabase
      .from('stores')
      .insert({
        owner_id: user.id,
        name: storeName.trim(),
        slug,
        bio: bio.trim() || null,
        category,
        is_direct_creator: isDirectCreator,
        verification_status: isDirectCreator ? 'verified' : 'pending',
      })
      .select('id, slug')
      .single()

    if (storeError || !newStore) {
      setSaving(false)
      setFeedback({ type: 'err', text: `Error al crear el local: ${storeError?.message}` })
      return
    }

    const { error: productError } = await supabase.from('products').insert({
      store_id: newStore.id,
      title: productTitle.trim(),
      materials_cost: priceData.materialsCost,
      labor_hours: priceData.laborHours,
      price: priceData.finalPublicPrice,
      production_type: productionType,
      fair_price_verified: priceData.isFairPriceVerified,
    })

    setSaving(false)

    if (productError) {
      setFeedback({ type: 'err', text: `Local creado, pero falló el producto: ${productError.message}` })
      return
    }

    setProductTitle('')
    setPriceData(null)
    setFeedback({
      type: 'ok',
      text: `¡Listo! Tu local "${storeName}" ya está verificado en Fisti Fisti.`,
    })
    loadDashboard()
  }

  // Agregar un producto nuevo a un local existente
  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!myStore || !productTitle.trim() || !priceData) {
      setFeedback({
        type: 'err',
        text: 'Escribe el nombre del producto y presiona "Usar este precio en mi producto" en la calculadora.',
      })
      return
    }

    setSaving(true)
    setFeedback(null)

    const { error } = await supabase.from('products').insert({
      store_id: myStore.id,
      title: productTitle.trim(),
      materials_cost: priceData.materialsCost,
      labor_hours: priceData.laborHours,
      price: priceData.finalPublicPrice,
      production_type: productionType,
      fair_price_verified: priceData.isFairPriceVerified,
    })

    setSaving(false)

    if (error) {
      setFeedback({ type: 'err', text: `No se pudo publicar el producto: ${error.message}` })
      return
    }

    setProductTitle('')
    setPriceData(null)
    setFeedback({
      type: 'ok',
      text: 'Producto agregado a tu vitrina en Fisti Fisti.',
    })
    loadDashboard()
  }

  // Actualizar estado de un pedido recibido
  async function handleStatusChange(
    subOrderId: string,
    newStatus: 'preparing' | 'shipped' | 'delivered'
  ) {
    setUpdatingOrderId(subOrderId)
    const { error } = await supabase
      .from('sub_orders')
      .update({ fulfillment_status: newStatus })
      .eq('id', subOrderId)

    setUpdatingOrderId(null)

    if (!error) {
      setSubOrders((prev) =>
        prev.map((o) => (o.id === subOrderId ? { ...o, fulfillment_status: newStatus } : o))
      )
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-600">Cargando panel de tu local...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Encabezado */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-700 p-8 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <Store className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-bold">
                {myStore ? myStore.name : 'Abre tu espacio en Fisti Fisti'}
              </h1>
              <p className="text-sm text-emerald-100">
                {myStore
                  ? `${myStore.category} • Conectado como ${userEmail}`
                  : `Conectado como ${userEmail ?? '...'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {myStore && (
              <Link
                href={`/${myStore.slug}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
              >
                Ver mi vitrina <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              href="/"
              className="rounded-lg bg-emerald-800 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900"
            >
              Ir a la Plaza
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900"
            >
              <LogOut className="h-4 w-4" /> Salir
            </button>
          </div>
        </header>

        {/* VISTA 1: USUARIO QUE YA TIENE LOCAL */}
        {myStore ? (
          <>
            {/* Sección de Pedidos Recibidos */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-emerald-700" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Pedidos recibidos en tu local ({subOrders.length})
                  </h2>
                </div>
              </div>

              {subOrders.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Aún no has recibido pedidos. Cuando alguien compre en tu local, aparecerá aquí.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {subOrders.map((order) => {
                    const orderMeta = Array.isArray(order.orders) ? order.orders[0] : order.orders
                    const formattedDate = orderMeta?.created_at
                      ? new Date(orderMeta.created_at).toLocaleDateString('es-CL', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''

                    return (
                      <div
                        key={order.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                              #{order.order_id.slice(0, 8)}
                            </span>
                            {formattedDate && (
                              <span className="text-xs text-slate-500">{formattedDate}</span>
                            )}
                          </div>
                          <p className="mt-1 text-base font-extrabold text-slate-900">
                            Total directo para tu local: ${Number(order.subtotal).toLocaleString('es-CL')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-xs font-medium text-slate-600">Estado:</label>
                          <select
                            disabled={updatingOrderId === order.id}
                            value={order.fulfillment_status}
                            onChange={(e) =>
                              handleStatusChange(
                                order.id,
                                e.target.value as 'preparing' | 'shipped' | 'delivered'
                              )
                            }
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                              order.fulfillment_status === 'delivered'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : order.fulfillment_status === 'shipped'
                                  ? 'border-blue-300 bg-blue-50 text-blue-800'
                                  : 'border-amber-300 bg-amber-50 text-amber-800'
                            }`}
                          >
                            <option value="preparing">En preparación</option>
                            <option value="shipped">Enviado / Listo para entrega</option>
                            <option value="delivered">Entregado</option>
                          </select>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {/* Sección de Agregar Nuevo Producto + Catálogo Actual */}
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="space-y-6">
                <form
                  onSubmit={handleAddProduct}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-center gap-2">
                    <PlusCircle className="h-5 w-5 text-emerald-700" />
                    <h2 className="text-lg font-bold text-slate-900">Agregar nuevo producto</h2>
                  </div>

                  <label className="block text-sm">
                    <span className="font-medium text-slate-700">Nombre del producto o servicio</span>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Cuenco de greda rústico"
                      value={productTitle}
                      onChange={(e) => setProductTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                    />
                  </label>

                  <div className="space-y-2 text-sm">
                    <span className="font-medium text-slate-700">Modalidad de entrega</span>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setProductionType('made_to_order')}
                        className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 font-medium ${
                          productionType === 'made_to_order'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <Hammer className="h-4 w-4" /> Hecho a pedido
                      </button>
                      <button
                        type="button"
                        onClick={() => setProductionType('in_stock')}
                        className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 font-medium ${
                          productionType === 'in_stock'
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Entrega inmediata
                      </button>
                    </div>
                  </div>

                  {priceData && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950">
                      Precio calculado listo:{' '}
                      <strong>${priceData.finalPublicPrice.toLocaleString('es-CL')}</strong>{' '}
                      {priceData.isFairPriceVerified ? '• Sello Precio Justo Verificado' : ''}
                    </div>
                  )}

                  {feedback && (
                    <div
                      className={`rounded-xl p-3 text-xs ${
                        feedback.type === 'ok'
                          ? 'bg-emerald-100 font-medium text-emerald-900'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {saving ? 'Publicando...' : 'Publicar en mi vitrina'}
                  </button>
                </form>

                {/* Lista de productos actuales del local */}
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="mb-3 text-base font-bold text-slate-900">
                    Productos activos en tu local ({products.length})
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {products.map((prod) => (
                      <div key={prod.id} className="flex items-center justify-between py-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{prod.title}</p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                            <span>
                              {prod.production_type === 'made_to_order' ? 'A pedido' : 'En stock'}
                            </span>
                            {prod.fair_price_verified && (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700">
                                <ShieldCheck className="h-3.5 w-3.5" /> Precio Justo
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-slate-900">
                          ${Number(prod.price).toLocaleString('es-CL')}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section>
                <FairPriceCalculator onPriceCalculated={(data) => setPriceData(data)} />
              </section>
            </div>
          </>
        ) : (
          /* VISTA 2: USUARIO NUEVO SIN LOCAL AÚN */
          <div className="grid gap-8 lg:grid-cols-2">
            <form
              onSubmit={handleCreateStoreAndProduct}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-lg font-bold text-slate-900">1. Datos de tu local</h2>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">Nombre de tu local</span>
                <input
                  type="text"
                  required
                  placeholder="Ej. Taller Cerámica del Sur"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">Historia corta de tu oficio</span>
                <textarea
                  rows={2}
                  placeholder="Ej. Piezas hechas a mano con materiales locales."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">Rubro en la Plaza</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                >
                  <option>Artesanía y Manualidades</option>
                  <option>Repostería y Alimentos Caseros</option>
                  <option>Ropa y Confección Propia</option>
                  <option>Servicios para Emprendedores (B2B)</option>
                </select>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
                <input
                  type="checkbox"
                  checked={isDirectCreator}
                  onChange={(e) => setIsDirectCreator(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded text-emerald-600"
                />
                <span>
                  <strong>Compromiso Directo del Creador:</strong> Elaboro o ejecuto directamente lo
                  que ofrezco (cero reventa industrial).
                </span>
              </label>

              <hr className="border-slate-200" />

              <h2 className="text-lg font-bold text-slate-900">2. Tu primer producto o servicio</h2>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">¿Qué vas a ofrecer?</span>
                <input
                  type="text"
                  required
                  placeholder="Ej. Taza de greda esmaltada a mano"
                  value={productTitle}
                  onChange={(e) => setProductTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>

              <div className="space-y-2 text-sm">
                <span className="font-medium text-slate-700">Modalidad de entrega</span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setProductionType('made_to_order')}
                    className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 font-medium ${
                      productionType === 'made_to_order'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <Hammer className="h-4 w-4" /> Hecho a pedido
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductionType('in_stock')}
                    className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 font-medium ${
                      productionType === 'in_stock'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Entrega inmediata
                  </button>
                </div>
              </div>

              {priceData && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950">
                  Precio seleccionado:{' '}
                  <strong>${priceData.finalPublicPrice.toLocaleString('es-CL')}</strong>{' '}
                  {priceData.isFairPriceVerified ? '• Sello Precio Justo Verificado' : ''}
                </div>
              )}

              {feedback && (
                <div
                  className={`rounded-xl p-3 text-sm ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-100 font-medium text-emerald-900'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? 'Guardando en Fisti Fisti...' : 'Publicar mi local y primer producto'}
              </button>
            </form>

            <section>
              <FairPriceCalculator onPriceCalculated={(data) => setPriceData(data)} />
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
