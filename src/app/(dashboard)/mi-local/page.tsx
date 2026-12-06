'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Store, CheckCircle2, Hammer, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { FairPriceCalculator, CalculatedPriceData } from '@/components/FairPriceCalculator'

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

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [storeName, setStoreName] = useState('')
  const [bio, setBio] = useState('')
  const [category, setCategory] = useState('Artesanía y Manualidades')
  const [isDirectCreator, setIsDirectCreator] = useState(true)
  const [productTitle, setProductTitle] = useState('')
  const [productionType, setProductionType] = useState<'made_to_order' | 'in_stock'>('made_to_order')
  const [priceData, setPriceData] = useState<CalculatedPriceData | null>(null)

  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push('/login')
      } else {
        setUserEmail(data.user.email ?? 'Emprendedor')
      }
    })
  }, [router, supabase])

  async function handlePublish(e: React.FormEvent) {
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

    setFeedback({
      type: 'ok',
      text: `¡Listo! Tu local "${storeName}" ya está verificado en Fisti Fisti con su primer producto publicado.`,
    })
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-emerald-700 p-8 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <Store className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-bold">Abre tu espacio en Fisti Fisti</h1>
              <p className="text-sm text-emerald-100">
                Conectado como <strong>{userEmail ?? '...'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-900"
          >
            <LogOut className="h-4 w-4" /> Salir
          </button>
        </header>

        <div className="grid gap-8 lg:grid-cols-2">
          <form
            onSubmit={handlePublish}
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
                placeholder="Ej. Piezas hechas a mano en San Bernardo con arcilla local."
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
                <strong>Compromiso Directo del Creador:</strong> Elaboro o ejecuto directamente lo que ofrezco (cero reventa industrial).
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
                Precio seleccionado: <strong>${priceData.finalPublicPrice.toLocaleString('es-CL')}</strong>{' '}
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
      </div>
    </main>
  )
}
