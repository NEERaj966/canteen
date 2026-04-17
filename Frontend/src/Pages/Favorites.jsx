import React, { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { OrderDataContext } from '../Context/OrderDataContext.js'

const Favorites = () => {
  const { addToCart } = React.useContext(OrderDataContext)
  const navigate = useNavigate()
  const [favorites, setFavorites] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const fetchFavorites = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      setFavorites([])
      return
    }

    setIsLoading(true)
    setError('')
    try {
      const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/users/favorites`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 200) {
        setFavorites(res.data?.data ?? [])
      }
    } catch (err) {
      console.log(err)
      setError(err?.response?.data?.message || 'Unable to load favorites.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFavorites()
  }, [fetchFavorites])

  const handleRemove = async (id) => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login')
      return
    }

    try {
      const res = await axios.delete(`${import.meta.env.VITE_BASE_URL}/api/v1/users/favorites/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (res.status === 200) {
        setFavorites(res.data?.data ?? [])
      }
    } catch (err) {
      console.log(err)
    }
  }

  const handleOrderNow = (item) => {
    addToCart(item)
    navigate('/orders')
  }

  const token = localStorage.getItem('token')

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-b from-amber-50 to-white py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Favorites</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">Your saved items</h1>
          <p className="mt-2 text-sm text-slate-600">
            Reorder your favorite dishes in one click.
          </p>
        </div>
      </section>

      <section className="py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {!token ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">Login to see your favorites.</p>
              <p className="mt-1 text-xs text-slate-500">Sign in and save dishes to reorder faster.</p>
            </div>
          ) : isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm text-slate-600">Loading favorites...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
              <p className="text-sm font-semibold text-rose-700">{error}</p>
            </div>
          ) : favorites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">No favorites yet.</p>
              <p className="mt-1 text-xs text-slate-500">Tap the heart icon on a dish to save it.</p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {favorites.map((item) => {
                const itemId = item._id || item.id
                const itemQuantity = Number(item.quantity ?? 0)
                const inStock = item.isAvailable !== false && itemQuantity > 0
                return (
                  <article
                    key={itemId}
                    className="overflow-hidden rounded-3xl border border-amber-100/80 bg-white shadow-sm"
                  >
                    <div className="h-36 w-full bg-slate-100">
                      <img
                        src={
                          item.imageUrl ||
                          'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80'
                        }
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.category || 'Other'}</p>
                        </div>
                        <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                          ₹{item.price}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700">{(item.rating ?? 0).toFixed(1)}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {inStock ? `${itemQuantity} left` : 'Out of stock'}
                        </span>
                      </div>
                      <div className="mt-4 space-y-2">
                        <button
                          type="button"
                          onClick={() => handleOrderNow(item)}
                          disabled={!inStock}
                          className="w-full rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                        >
                          {inStock ? 'Order now' : 'Out of stock'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(itemId)}
                          className="w-full rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default Favorites
