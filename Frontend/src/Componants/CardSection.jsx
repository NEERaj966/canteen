import React, { useContext, useEffect, useState } from 'react'
import axios from 'axios'
import { AdminDataContext } from '../Context/AdminDataContext.js'
import { OrderDataContext } from '../Context/OrderDataContext.js'
import { useNavigate } from 'react-router-dom'

const CardSection = ({ title = 'Popular Picks', adminMode = false, limitTopRated = null }) => {
  const { Admin } = useContext(AdminDataContext)
  const { addToCart } = useContext(OrderDataContext)
  const isAdmin = adminMode && Admin
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', price: '', quantity: '', rating: 4.5, category: 'Breakfast' })
  const [imageFile, setImageFile] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({
    name: '',
    price: '',
    quantity: '',
    rating: 4.5,
    category: 'Breakfast',
  })
  const [editImageFile, setEditImageFile] = useState(null)
  const [ratingSubmitting, setRatingSubmitting] = useState({})
  const [favoriteIds, setFavoriteIds] = useState([])
  const [favoriteUpdating, setFavoriteUpdating] = useState({})

  useEffect(() => {
    const fetchItems = async () => {
      setIsLoading(true)
      setError('')
      try {
        const token = localStorage.getItem('adminToken')
        const endpoint = adminMode ? '/api/v1/foodcards/my' : '/api/v1/foodcards'
        const res = await axios.get(`${import.meta.env.VITE_BASE_URL}${endpoint}`, {
          headers: adminMode
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        })

        if (res.status === 200) {
          setItems(res.data?.data ?? [])
        }
      } catch (err) {
        console.log(err)
        setError(adminMode ? 'Unable to load your food cards.' : 'Unable to load food cards.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchItems()
  }, [adminMode])

  useEffect(() => {
    const fetchFavorites = async () => {
      if (adminMode) return
      const token = localStorage.getItem('token')
      if (!token) {
        setFavoriteIds([])
        return
      }

      try {
        const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/users/favorites`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (res.status === 200) {
          const favorites = res.data?.data ?? []
          setFavoriteIds(favorites.map((fav) => fav._id || fav.id))
        }
      } catch (err) {
        console.log(err)
      }
    }

    fetchFavorites()
  }, [adminMode])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleEditChange = (e) => {
    const { name, value } = e.target
    setEditForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    setImageFile(file || null)
  }

  const handleEditImageChange = (e) => {
    const file = e.target.files?.[0]
    setEditImageFile(file || null)
  }

  const addItem = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || form.price === '' || form.quantity === '') return

    try {
      const token = localStorage.getItem('adminToken')
      const payload = new FormData()
      payload.append('name', form.name.trim())
      payload.append('price', Number(form.price))
      payload.append('quantity', Number(form.quantity))
      payload.append('rating', Number(form.rating))
      payload.append('category', form.category)
      if (imageFile) {
        payload.append('image', imageFile)
      }

      const res = await axios.post(`${import.meta.env.VITE_BASE_URL}/api/v1/foodcards`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 201 || res.status === 200) {
        const created = res.data?.data
        if (created) {
          setItems((prev) => [created, ...prev])
        }
        setForm({ name: '', price: '', quantity: '', rating: 4.5, category: form.category })
        setImageFile(null)
      }
    } catch (err) {
      console.log(err)
    }
  }

  const startEdit = (item) => {
    setEditingId(item._id)
    setEditForm({
      name: item.name,
      price: item.price,
      quantity: item.quantity ?? 0,
      rating: item.rating ?? 4.5,
      category: item.category ?? 'Breakfast',
    })
    setEditImageFile(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ name: '', price: '', quantity: '', rating: 4.5, category: 'Breakfast' })
    setEditImageFile(null)
  }

  const saveEdit = async (id) => {
    if (!editForm.name.trim() || editForm.price === '' || editForm.quantity === '') return

    try {
      const token = localStorage.getItem('adminToken')
      const payload = new FormData()
      payload.append('name', editForm.name.trim())
      payload.append('price', Number(editForm.price))
      payload.append('quantity', Number(editForm.quantity))
      payload.append('rating', Number(editForm.rating))
      payload.append('category', editForm.category)
      if (editImageFile) {
        payload.append('image', editImageFile)
      }

      const res = await axios.put(`${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${id}`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 200) {
        const updated = res.data?.data
        if (updated) {
          setItems((prev) => prev.map((item) => (item._id === id ? updated : item)))
        }
        cancelEdit()
      }
    } catch (err) {
      console.log(err)
    }
  }

  const removeItem = async (id) => {
    try {
      const token = localStorage.getItem('adminToken')
      const res = await axios.delete(`${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 200) {
        setItems((prev) => prev.filter((item) => item._id !== id))
      }
    } catch (err) {
      console.log(err)
    }
  }

  const submitRating = async (id, ratingValue) => {
    const numericRating = Number(ratingValue)
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) return
    setRatingSubmitting((prev) => ({ ...prev, [id]: true }))

    try {
      const token = localStorage.getItem('token')
      if (!token) {
        navigate('/login')
        setRatingSubmitting((prev) => ({ ...prev, [id]: false }))
        return
      }

      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${id}/reviews`,
        { rating: numericRating, comment: '' },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      if (res.status === 200) {
        const updated = res.data?.data
        if (updated) {
          setItems((prev) =>
            prev.map((item) =>
              (item._id || item.id) === id
                ? { ...item, rating: updated.rating, reviewCount: updated.reviewCount }
                : item,
            ),
          )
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

  const toggleFavorite = async (itemId) => {
    if (!itemId) return
    if (adminMode) return

    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/login')
      return
    }

    const isFav = favoriteIds.includes(itemId)
    setFavoriteUpdating((prev) => ({ ...prev, [itemId]: true }))

    try {
      const url = `${import.meta.env.VITE_BASE_URL}/api/v1/users/favorites/${itemId}`
      const res = isFav
        ? await axios.delete(url, { headers: { Authorization: `Bearer ${token}` } })
        : await axios.post(url, {}, { headers: { Authorization: `Bearer ${token}` } })

      if (res.status === 200) {
        const favorites = res.data?.data ?? []
        setFavoriteIds(favorites.map((fav) => fav._id || fav.id))
      }
    } catch (err) {
      console.log(err)
    } finally {
      setFavoriteUpdating((prev) => ({ ...prev, [itemId]: false }))
    }
  }

  const visibleItems = React.useMemo(() => {
    if (isAdmin || !limitTopRated) {
      return items
    }
    return [...items]
      .sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0))
      .slice(0, limitTopRated)
  }, [isAdmin, items, limitTopRated])

  return (
    <section className="bg-gradient-to-b from-white via-amber-50/40 to-white py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">Handpicked dishes from today&apos;s canteen menu.</p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-amber-700">
            Fresh Today
          </span>
        </div>

        {isAdmin && (
          <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">Add food card</p>
            <form className="mt-4 grid gap-4 sm:grid-cols-5" onSubmit={addItem}>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Food name"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
              <input
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                placeholder="Price"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
              <input
                name="quantity"
                type="number"
                min="0"
                value={form.quantity}
                onChange={handleChange}
                placeholder="Qty"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
              <input
                name="rating"
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={form.rating}
                onChange={handleChange}
                placeholder="Rating"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              >
                <option>Breakfast</option>
                <option>Lunch</option>
                <option>Dinner</option>
                <option>Snacks</option>
                <option>Beverages</option>
                <option>Other</option>
              </select>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                className="sm:col-span-5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Add card
              </button>
            </form>
          </div>
        )}

        <div className="mt-10 grid justify-items-center gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {isLoading && <p className="text-sm text-slate-500 sm:col-span-2 lg:col-span-3 xl:col-span-4">Loading...</p>}
          {error && <p className="text-sm text-rose-600 sm:col-span-2 lg:col-span-3 xl:col-span-4">{error}</p>}
          {!isLoading && !error && items.length === 0 && (
            <p className="text-sm text-slate-500 sm:col-span-2 lg:col-span-3 xl:col-span-4">No food cards yet.</p>
          )}
          {visibleItems.map((item) => {
            const itemId = item._id ?? item.id
            const isEditing = isAdmin && editingId === itemId
            const roundedRating = Math.max(0, Math.min(5, Math.round(item.rating || 0)))
            const itemQuantity = Number(item.quantity ?? 0)
            const inStock = item.isAvailable !== false && itemQuantity > 0
            const isFavorite = favoriteIds.includes(itemId)
            return (
              <div
                key={itemId}
                className="group w-full max-w-[250px] overflow-hidden rounded-3xl border border-amber-100/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative h-36 w-full bg-slate-100">
                  <img
                    src={item.imageUrl || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80'}
                    alt={item.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur">
                    {item.category || 'Special'}
                  </span>
                  {!isAdmin && (
                    <button
                      type="button"
                      onClick={() => toggleFavorite(itemId)}
                      disabled={Boolean(favoriteUpdating[itemId])}
                      className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-700 backdrop-blur hover:bg-white disabled:opacity-60"
                      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      {isFavorite ? '♥' : '♡'}
                    </button>
                  )}
                </div>
                <div className="p-3.5">
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        name="name"
                        value={editForm.name}
                        onChange={handleEditChange}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                      />
                      <input
                        name="price"
                        type="number"
                        value={editForm.price}
                        onChange={handleEditChange}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                      />
                      <input
                        name="rating"
                        type="number"
                        step="0.1"
                        min="0"
                        max="5"
                        value={editForm.rating}
                        onChange={handleEditChange}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                      />
                      <input
                        name="quantity"
                        type="number"
                        min="0"
                        value={editForm.quantity}
                        onChange={handleEditChange}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                      />
                      <select
                        name="category"
                        value={editForm.category}
                        onChange={handleEditChange}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                      >
                        <option>Breakfast</option>
                        <option>Lunch</option>
                        <option>Dinner</option>
                        <option>Snacks</option>
                        <option>Beverages</option>
                        <option>Other</option>
                      </select>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEditImageChange}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(itemId)}
                          className="flex-1 rounded-full bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="flex-1 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                          <p className="mt-1 text-xs text-slate-500">Chef&apos;s canteen favorite</p>
                        </div>
                        <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">₹{item.price}</span>
                      </div>


                      <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700">{(item.rating ?? 0).toFixed(1)}</span>
                      <span className="text-[11px] text-slate-500">
                        {Number(item.reviewCount || 0)} reviews
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {inStock ? `${itemQuantity} left` : 'Out of stock'}
                      </span>
                      </div>


                      {isAdmin ? (
                        <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(itemId)}
                            className="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => submitRating(itemId, star)}
                                  disabled={Boolean(ratingSubmitting[itemId])}
                                  aria-label={`Rate ${item.name} ${star} star${star > 1 ? 's' : ''}`}
                                  className={`text-lg leading-none transition ${
                                    star <= roundedRating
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
                            disabled={!inStock}
                            className="w-full rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                          >
                            {inStock ? 'Order now' : 'Out of stock'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default CardSection
