'use client'

import { useState } from 'react'
import { ShieldCheck, Sparkles, Calculator } from 'lucide-react'
import { calculateFairPrice } from '@/schemas/fair-price'

export type CalculatedPriceData = {
  finalPublicPrice: number
  isFairPriceVerified: boolean
  materialsCost: number
  laborHours: number
}

export function FairPriceCalculator({
  onPriceCalculated,
}: {
  onPriceCalculated?: (data: CalculatedPriceData) => void
}) {
  const [materialsCost, setMaterialsCost] = useState(3500)
  const [laborHours, setLaborHours] = useState(2)
  const [hourlyRate, setHourlyRate] = useState(5000)
  const [marginPercent, setMarginPercent] = useState(25)
  const [isInitialBoost, setIsInitialBoost] = useState(true)

  const result = calculateFairPrice({
    materialsCost,
    laborHours,
    hourlyRate,
    marginPercent,
    isInitialBoost,
  })

  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-emerald-600" />
          <h3 className="text-lg font-bold text-slate-900">Calculadora de Precio Justo</h3>
        </div>
        {result.isFairPriceVerified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4" /> Precio Justo Verificado
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
            Margen alto (fuera de banda sugerida)
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-medium text-slate-700">1. Costo de materiales ($)</span>
          <input
            type="number"
            min={0}
            value={materialsCost}
            onChange={(e) => setMaterialsCost(Number(e.target.value) || 0)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">2. Horas de elaboración</span>
          <input
            type="number"
            step="0.5"
            min={0.5}
            value={laborHours}
            onChange={(e) => setLaborHours(Number(e.target.value) || 0.5)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">3. Valor por tu hora de oficio ($)</span>
          <input
            type="number"
            min={1000}
            step={500}
            value={hourlyRate}
            onChange={(e) => setHourlyRate(Number(e.target.value) || 1000)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
          />
        </label>

        <label className="block text-sm">
          <span className="font-medium text-slate-700">
            4. Margen para crecer ({marginPercent}%)
          </span>
          <input
            type="range"
            min={10}
            max={70}
            value={marginPercent}
            onChange={(e) => setMarginPercent(Number(e.target.value))}
            className="mt-3 w-full accent-emerald-600"
          />
        </label>
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isInitialBoost}
          onChange={(e) => setIsInitialBoost(e.target.checked)}
          className="h-4 w-4 rounded text-emerald-600"
        />
        <Sparkles className="h-4 w-4 text-amber-500" />
        Aplicar <strong>Impulso Inicial (0% comisión)</strong> para primeras ventas
      </label>

      <div className="mt-6 rounded-xl bg-slate-50 p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-600">Precio sugerido en la Plaza:</span>
          <span className="text-2xl font-extrabold text-slate-900">
            ${result.finalPublicPrice.toLocaleString('es-CL')}
          </span>
        </div>
        <div className="mt-2 space-y-1 border-t border-slate-200 pt-2 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>Recibes directo en tu bolsillo ({result.creatorSharePercent}%):</span>
            <strong className="text-emerald-700">
              ${result.creatorNetTotal.toLocaleString('es-CL')}
            </strong>
          </div>
          <div className="flex justify-between">
            <span>Aporte mantención y seguridad Fisti Fisti:</span>
            <span>${result.platformFee.toLocaleString('es-CL')}</span>
          </div>
        </div>

        {onPriceCalculated && (
          <button
            type="button"
            onClick={() =>
              onPriceCalculated({
                finalPublicPrice: result.finalPublicPrice,
                isFairPriceVerified: result.isFairPriceVerified,
                materialsCost,
                laborHours,
              })
            }
            className="mt-4 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Usar este precio en mi producto
          </button>
        )}
      </div>
    </div>
  )
}
