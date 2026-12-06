import { z } from 'zod'

export const fairPriceSchema = z.object({
  materialsCost: z.number().min(0, 'El costo de materiales no puede ser negativo'),
  laborHours: z.number().min(0.1, 'Ingresa al menos 0.1 horas de trabajo'),
  hourlyRate: z.number().min(1000, 'Define un valor justo por tu hora de oficio'),
  marginPercent: z.number().min(5).max(80),
  isInitialBoost: z.boolean().default(true), // 0% comisión en primeras ventas
})

export type FairPriceInput = z.infer<typeof fairPriceSchema>

export function calculateFairPrice(input: FairPriceInput) {
  const laborCost = input.laborHours * input.hourlyRate
  const productionCost = input.materialsCost + laborCost
  const creatorProfit = Math.round(productionCost * (input.marginPercent / 100))
  const creatorNetTotal = Math.round(productionCost + creatorProfit)

  // Impulso inicial: 0% comisión; tarifa estándar topada: 5%
  const feeRate = input.isInitialBoost ? 0 : 0.05
  const platformFee = Math.round(creatorNetTotal * feeRate)
  const finalPublicPrice = creatorNetTotal + platformFee

  // Sello Precio Justo si el margen de utilidad se mantiene hasta 45%
  const isFairPriceVerified = input.marginPercent <= 45

  return {
    productionCost: Math.round(productionCost),
    creatorProfit,
    creatorNetTotal,
    platformFee,
    finalPublicPrice,
    isFairPriceVerified,
    creatorSharePercent: Math.round((creatorNetTotal / finalPublicPrice) * 100),
  }
}
