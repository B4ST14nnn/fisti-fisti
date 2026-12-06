import { Suspense } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ShieldCheck, Store } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { AddToCartButton } from '@/components/AddToCartButton'
import { CartNavButton } from '@/components/CartNavButton'

async function StoreDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: store } = await supabase
    .from('stores')
    .select('id, name, slug, bio, category, verification_status')
    .eq('slug', slug)
    .single()

  if (!store) {
    notFound()
  }

  const { data: products } = await supabase
    .from('products')
    .select('id, title, price, production_type, fair_price_verified')
    .eq('store_id', store.id)
    .eq('is_active', true)

  return (
    <>
      <header className="bg-slate-900 px-4 py-12 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <ShieldCheck className="h-4 w-4" /> Local Verificado • {store.category}
          </div>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-extrabold">
            <Store className="h-8 w-8 text-emerald-400" />
            {store.name}
          </h1>
          {store.bio && <p className="mt-3 max-w-2xl text-slate-300">{store.bio}</p>}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10">
        <h2 className="mb-6 text-xl font-bold text-slate-900">Catálogo del local</h2>

        {!products || products.length === 0 ? (
          <p className="text-slate-600">Este local aún está preparando su catálogo.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  {product.fair_price_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      <ShieldCheck className="h-3.5 w-3.5" /> Precio Justo Verificado
                    </span>
                  )}
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{product.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {product.production_type === 'made_to_order'
                      ? 'Elaborado a pedido por el creador'
                      : 'Disponible para entrega'}
                  </p>
                </div>

                <div className="mt-4">
                  <p className="text-2xl font-extrabold text-slate-900">
                    ${Number(product.price).toLocaleString('es-CL')}
                  </p>
                  <AddToCartButton
                    productId={product.id}
                    title={product.title}
                    price={Number(product.price)}
                    storeId={store.id}
                    storeName={store.name}
                    storeSlug={store.slug}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  )
}

export default function LocalStorePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" /> Volver a la Plaza Fisti Fisti
          </Link>
          <CartNavButton />
        </div>
      </nav>

      <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-10 text-sm text-slate-500">Cargando vitrina del local...</p>}>
        <StoreDetailContent params={params} />
      </Suspense>
    </div>
  )
}
