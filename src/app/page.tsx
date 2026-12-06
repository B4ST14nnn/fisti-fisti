import { Suspense } from 'react'
import Link from 'next/link'
import { Store, ShieldCheck, Sparkles, ArrowRight, Hammer, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { AddToCartButton } from '@/components/AddToCartButton'
import { CartNavButton } from '@/components/CartNavButton'

async function PlazaContent() {
  const supabase = await createClient()

  const { data: stores } = await supabase
    .from('stores')
    .select('id, name, slug, bio, category, is_direct_creator')
    .eq('verification_status', 'verified')
    .order('created_at', { ascending: false })

  const { data: products } = await supabase
    .from('products')
    .select('id, title, price, production_type, fair_price_verified, store_id, stores(name, slug, category)')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  return (
    <>
      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Locales de la Plaza</h2>
          <p className="text-sm text-slate-600">
            Espacios verificados atendidos directamente por sus creadores
          </p>
        </div>

        {!stores || stores.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-slate-600">Aún no hay locales publicados en la plaza.</p>
            <Link
              href="/login"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Ser el primer local verificado <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {stores.map((store) => (
              <Link
                key={store.id}
                href={`/${store.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-400 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {store.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="h-4 w-4" /> Verificado
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-emerald-700">
                    {store.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {store.bio || 'Emprendimiento local verificado en Fisti Fisti.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-1 text-sm font-semibold text-emerald-700">
                  Entrar al local <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Vitrinas Destacadas</h2>
          <p className="text-sm text-slate-600">
            Productos y servicios con costos transparentes
          </p>
        </div>

        {!products || products.length === 0 ? (
          <p className="text-sm text-slate-500">
            Cuando publiques tu primer producto desde &ldquo;Abrir mi local gratis&rdquo;, aparecerá aquí.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => {
              const storeInfo = Array.isArray(product.stores)
                ? product.stores[0]
                : product.stores

              return (
                <div
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {product.fair_price_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <ShieldCheck className="h-3.5 w-3.5" /> Precio Justo
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                        {product.production_type === 'made_to_order' ? (
                          <>
                            <Hammer className="h-3 w-3" /> A pedido
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Stock
                          </>
                        )}
                      </span>
                    </div>

                    <h3 className="mt-3 font-bold text-slate-900">{product.title}</h3>
                    {storeInfo && (
                      <Link
                        href={`/${storeInfo.slug}`}
                        className="mt-1 block text-xs text-emerald-700 hover:underline"
                      >
                        Local: {storeInfo.name}
                      </Link>
                    )}
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <span className="text-xl font-extrabold text-slate-900">
                      ${Number(product.price).toLocaleString('es-CL')}
                    </span>
                    <AddToCartButton
                      productId={product.id}
                      title={product.title}
                      price={Number(product.price)}
                      storeId={product.store_id}
                      storeName={storeInfo?.name ?? 'Local Fisti Fisti'}
                      storeSlug={storeInfo?.slug ?? ''}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}

export default function MallHomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-emerald-700">
            <Store className="h-6 w-6" />
            <span>Fisti Fisti</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Link
              href="/pasaje-b2b"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50"
            >
              Pasaje B2B
            </Link>
            <CartNavButton />
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Ingresar
            </Link>
            <Link
              href="/mi-local"
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Abrir mi local gratis
            </Link>
          </div>
        </div>
      </nav>

      <header className="bg-emerald-800 px-4 py-14 text-white">
        <div className="mx-auto max-w-6xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-emerald-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Mall colaborativo • Cero revendedores • Precios justos
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">
            Compra directo a creadores y emprendedores verificados
          </h1>
          <p className="mt-4 max-w-xl text-base text-emerald-100">
            Recorre los locales de nuestra plaza, apoya el oficio local sin sobreprecios y conecta
            con servicios para hacer crecer tu emprendimiento.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10">
        <Suspense fallback={<p className="text-sm text-slate-500">Cargando locales de la plaza...</p>}>
          <PlazaContent />
        </Suspense>
      </main>
    </div>
  )
}
