'use client'

import { useState } from 'react'
import { Store, CheckCircle2, Hammer } from 'lucide-react'
import { FairPriceCalculator } from '@/components/FairPriceCalculator'

export default function MiLocalPage() {
  const [storeName, setStoreName] = useState('')
  const [category, setCategory] = useState('Artesanía y Manualidades')
  const [isDirectCreator, setIsDirectCreator] = useState(true)
  const [productTitle, setProductTitle] = useState('')
  const [productionType, setProductionType] = useState<'made_to_order' | 'in_stock'>('made_to_order')
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null)
  const [isFair, setIsFair] = useState(true)

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-2xl bg-emerald-700 p-8 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <Store className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-bold">Abre tu espacio en Fisti Fisti</h1>
              <p className="text-sm text-emerald-100">
                Sin inversión inicial, sin revendedores y con cálculo de precio transparente.
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              1. Cuéntanos sobre tu emprendimiento
            </h2>

            <label className="block text-sm">
              <span className="font-medium text-slate-700">Nombre de tu local</span>
              <input
                type="text"
                placeholder="Ej. Taller Cerámica del Sur"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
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
                <strong>Compromiso Directo del Creador:</strong> Declaro que este producto o servicio es elaborado por mí (no es reventa industrial).
              </span>
            </label>

            <hr className="border-slate-200" />

            <h2 className="text-lg font-bold text-slate-900">
              2. Tu primer producto o servicio
            </h2>

            <label className="block text-sm">
              <span className="font-medium text-slate-700">¿Qué vas a ofrecer?</span>
              <input
                type="text"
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

            {selectedPrice !== null && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
                <strong>Vista previa lista:</strong> {productTitle || 'Tu producto'} en{' '}
                <strong>{storeName || 'Tu Local'}</strong> por{' '}
                <strong>${selectedPrice.toLocaleString('es-CL')}</strong>{' '}
                {isFair ? '(Con sello Precio Justo Verificado)' : ''}.
              </div>
            )}
          </section>

          <section>
            <FairPriceCalculator
              onPriceCalculated={(price, fair) => {
                setSelectedPrice(price)
                setIsFair(fair)
              }}
            />
          </section>
        </div>
      </div>
    </main>
  )
}
