'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Briefcase, ShieldCheck, Store, Clock, PlusCircle, ArrowLeft, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CartNavButton } from '@/components/CartNavButton'

const SERVICE_LABELS: Record<string, string> = {
  design: 'Diseño y Logos',
  photography: 'Fotografía de Producto',
  packaging: 'Etiquetas y Empaques',
  delivery: 'Reparto Local',
  advisory: 'Asesoría para Emprender',
}

type ServiceItem = {
  id: string
  store_id: string
  title: string
  service_type: string
  description: string
  fixed_price: number
  delivery_days: number
  stores: { name: string; slug: string; category: string } | { name: string; slug: string; category: string }[] | null
}

export default function PasajeB2BPage() {
  const supabase = createClient()
  const [services, setServices] = useState<ServiceItem[]>([])
  const [selectedFilter, setSelectedFilter] = useState<string>('all')
  const [myStoreId, setMyStoreId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [serviceType, setServiceType] = useState('design')
  const [description, setDescription] = useState('')
  const [fixedPrice, setFixedPrice] = useState(15000)
  const [deliveryDays, setDeliveryDays] = useState(3)

  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const loadData = useCallback(async () => {
    const { data: list } = await supabase
      .from('b2b_services')
      .select('id, store_id, title, service_type, description, fixed_price, delivery_days, stores(name, slug, category)')
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (list) setServices(list as ServiceItem[])

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      const { data: store } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle()

      if (store) setMyStoreId(store.id)
    }
  }, [supabase])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault()
    if (!myStoreId) return
    setSaving(true)
    setFeedback(null)

    const { error } = await supabase.from('b2b_services').insert({
      store_id: myStoreId,
      title: title.trim(),
      service_type: serviceType,
      description: description.trim(),
      fixed_price: fixedPrice,
      delivery_days: deliveryDays,
    })

    setSaving(false)

    if (error) {
      setFeedback({ type: 'err', text: `Error al publicar: ${error.message}` })
      return
    }

    setTitle('')
    setDescription('')
    setFeedback({ type: 'ok', text: 'Servicio publicado en el Pasaje B2B para otros locatarios.' })
    loadData()
  }

  async function handleRemoveService(serviceId: string) {
    const { error } = await supabase
      .from('b2b_services')
      .update({ is_active: false })
      .eq('id', serviceId)

    if (!error) {
      setServices((prev) => prev.filter((item) => item.id !== serviceId))
    }
  }

  const filteredServices =
    selectedFilter === 'all'
      ? services
      : services.filter((s) => s.service_type === selectedFilter)

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" /> Volver a la Plaza
          </Link>
          <div className="flex items-center gap-3">
            <CartNavButton />
            <Link
              href="/mi-local"
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Mi local
            </Link>
          </div>
        </div>
      </nav>

      <header className="bg-slate-900 px-4 py-12 text-white">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Briefcase className="h-4 w-4" /> Comunidad de Negocios • Ayuda Mutua
          </div>
          <h1 className="mt-2 text-3xl font-extrabold">Pasaje de Servicios entre Locales</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Contrata diseño, fotografía, empaques o reparto a otros creadores verificados de la
            plaza a precios justos y sin intermediarios.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">Servicios disponibles en la Plaza</h2>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedFilter('all')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                Todos
              </button>
              {Object.entries(SERVICE_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedFilter(key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selectedFilter === key
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              Aún no hay servicios publicados en esta categoría. Publica el tuyo desde el formulario
              de la derecha.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredServices.map((item) => {
                const storeInfo = Array.isArray(item.stores) ? item.stores[0] : item.stores
                const isMine = myStoreId === item.store_id

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                          {SERVICE_LABELS[item.service_type] ?? item.service_type}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <ShieldCheck className="h-3.5 w-3.5" /> Verificado
                          </span>
                          {isMine && (
                            <button
                              type="button"
                              onClick={() => handleRemoveService(item.id)}
                              title="Retirar servicio"
                              className="text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 className="mt-3 font-bold text-slate-900">{item.title}</h3>
                      <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                      {storeInfo && (
                        <Link
                          href={`/${storeInfo.slug}`}
                          className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                        >
                          <Store className="h-3.5 w-3.5" /> {storeInfo.name}{' '}
                          {isMine ? '(Tu local)' : ''}
                        </Link>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-extrabold text-slate-900">
                          ${Number(item.fixed_price).toLocaleString('es-CL')}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" /> {item.delivery_days} días
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Ofrece tu oficio a otros locales</h2>
          {!myStoreId ? (
            <p className="mt-2 text-sm text-slate-600">
              Primero debes{' '}
              <Link href="/mi-local" className="font-semibold text-emerald-700 underline">
                abrir tu local verificado
              </Link>{' '}
              para ofrecer servicios en el Pasaje B2B.
            </p>
          ) : (
            <form onSubmit={handleCreateService} className="mt-4 space-y-4">
              <label className="block text-sm">
                <span className="font-medium text-slate-700">Nombre del paquete</span>
                <input
                  type="text"
                  required
                  placeholder="Ej. Logo + 50 etiquetas adhesivas"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">Categoría</span>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                >
                  <option value="design">Diseño y Logos</option>
                  <option value="photography">Fotografía de Producto</option>
                  <option value="packaging">Etiquetas y Empaques</option>
                  <option value="delivery">Reparto Local</option>
                  <option value="advisory">Asesoría para Emprender</option>
                </select>
              </label>

              <label className="block text-sm">
                <span className="font-medium text-slate-700">¿Qué incluye exactamente?</span>
                <textarea
                  rows={2}
                  required
                  placeholder="Ej. Entrega en formato listo para imprimir y redes sociales."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                  <span className="font-medium text-slate-700">Precio fijo ($)</span>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={fixedPrice}
                    onChange={(e) => setFixedPrice(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                  />
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-700">Plazo (días)</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                  />
                </label>
              </div>

              {feedback && (
                <p
                  className={`rounded-lg p-2.5 text-xs font-medium ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <PlusCircle className="h-4 w-4" />
                {saving ? 'Publicando...' : 'Publicar servicio B2B'}
              </button>
            </form>
          )}
        </aside>
      </main>
    </div>
  )
}
