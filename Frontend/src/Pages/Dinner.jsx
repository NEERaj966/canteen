import React, { useContext, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import Footer from '../Componants/Footer'
import { OrderDataContext } from '../Context/OrderContext.jsx'

const Dinner = () => {
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [ratingSubmitting, setRatingSubmitting] = useState({})
  const { addToCart } = useContext(OrderDataContext)
  const navigate = useNavigate()

  useEffect(() => {
    const fetchItems = async () => {
      setIsLoading(true)
      setError('')
      try {
        const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/foodcards`)
        if (res.status === 200) {
          setItems(res.data?.data ?? [])
        }
      } catch (err) {
        console.log(err)
        setError('Unable to load dinner menu.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchItems()
  }, [])

  const submitRating = async (id, ratingValue) => {
    const numericRating = Number(ratingValue)
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) return
    setRatingSubmitting((prev) => ({ ...prev, [id]: true }))

    try {
      const res = await axios.patch(`${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${id}/rating`, {
        rating: numericRating,
      })

      if (res.status === 200) {
        const updated = res.data?.data
        if (updated) {
          setItems((prev) => prev.map((item) => (item._id === id ? updated : item)))
        }
      }
    } catch (err) {
      console.log(err)
    } finally {
      setRatingSubmitting((prev) => ({ ...prev, [id]: false }))
    }
  }

  const handleOrderNow = (item) => {
    addToCart(item)
    navigate('/orders')
  }

  const dinnerItems = useMemo(
    () =>
      items
        .filter((item) => (item.category ?? '').toLowerCase() === 'dinner')
        .sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0)),
    [items],
  )

  return (
    <div className="bg-amber-50/40">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Dinner Menu</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Evening dinner specials</h1>
          <p className="mt-2 text-sm text-slate-600">Only dinner items are shown on this page.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
          <aside className="h-fit rounded-2xl border border-amber-100 bg-white p-4 shadow-sm lg:sticky lg:top-28">
            <h2 className="text-sm font-semibold text-slate-900">Menu List</h2>
            <p className="mt-1 text-xs text-slate-500">Tap any item to jump quickly.</p>

            <div className="mt-4 space-y-2">
              {dinnerItems.length === 0 && !isLoading && !error && (
                <p className="text-xs text-slate-500">No dinner items yet.</p>
              )}
              {dinnerItems.map((item) => {
                const itemId = item._id ?? item.id
                return (
                  <a
                    key={itemId}
                    href={`#item-${itemId}`}
                    className="block rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:border-amber-300 hover:bg-amber-50"
                  >
                    {item.name}
                  </a>
                )
              })}
            </div>
          </aside>

          <div className="grid justify-items-center gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {isLoading && (
              <p className="text-sm text-slate-500 sm:col-span-2 lg:col-span-3 xl:col-span-4">
                Loading dinner items...
              </p>
            )}
            {error && <p className="text-sm text-rose-600 sm:col-span-2 lg:col-span-3 xl:col-span-4">{error}</p>}
            {!isLoading && !error && dinnerItems.length === 0 && (
              <p className="text-sm text-slate-500 sm:col-span-2 lg:col-span-3 xl:col-span-4">
                No dinner items available right now.
              </p>
            )}

            {dinnerItems.map((item) => {
              const itemId = item._id ?? item.id
              const roundedRating = Math.max(0, Math.min(5, Math.round(item.rating || 0)))
              const itemQuantity = Number(item.quantity ?? 0)
              const inStock = item.isAvailable !== false && itemQuantity > 0
              const stars = '★'.repeat(roundedRating) + '☆'.repeat(5 - roundedRating)
              return (
                <article
                  key={itemId}
                  id={`item-${itemId}`}
                  className="group w-full max-w-[250px] overflow-hidden rounded-3xl border border-amber-100/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-36 w-full bg-slate-100">
                    <img
                      src={
                        item.imageUrl ||
                        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80'
                      }
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur">
                      {item.category || 'Special'}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="mt-1 text-xs text-slate-500">Chef&apos;s canteen favorite</p>
                      </div>
                      <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">₹{item.price}</span>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      {/* <div className="flex items-center text-amber-500">{stars}</div> */}
                      <span className="text-xs font-semibold text-slate-700">{(item.rating ?? 0).toFixed(1)}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {inStock ? `${itemQuantity} left` : 'Out of stock'}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => submitRating(itemId, star)}
                            disabled={Boolean(ratingSubmitting[itemId])}
                            aria-label={`Rate ${item.name} ${star} star${star > 1 ? 's' : ''}`}
                            className={`text-lg leading-none transition ${star <= roundedRating
                                ? 'text-amber-500 hover:text-amber-600'
                                : 'text-slate-300 hover:text-amber-400'
                              } disabled:cursor-not-allowed disabled:opacity-60`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">
                        {ratingSubmitting[itemId] ? 'Saving...' : 'Tap star'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOrderNow(item)}
                      className="mt-4 w-full rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-amber-400"
                    >
                      Order now
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  )
}

export default Dinner
