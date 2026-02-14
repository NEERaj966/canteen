import React, { useEffect, useState } from 'react'
import axios from 'axios'

const HeroSection = ({ showAdmin = false, adminPortal = false }) => {
  const [menu, setMenu] = useState([])
  const [form, setForm] = useState({ name: '', price: '', quantity: '', category: 'Breakfast' })
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', price: '', quantity: '', category: 'Breakfast' })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchMenu = async () => {
      setIsLoading(true)
      setError('')
      try {
        const token = localStorage.getItem('adminToken')
        const endpoint = adminPortal ? '/api/v1/foodcards/my' : '/api/v1/foodcards'
        const res = await axios.get(`${import.meta.env.VITE_BASE_URL}${endpoint}`, {
          headers: adminPortal
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        })

        if (res.status === 200) {
          setMenu(res.data?.data ?? [])
        }
      } catch (err) {
        console.log(err)
        setError(adminPortal ? 'Unable to load your menu items right now.' : 'Unable to load menu right now.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchMenu()
  }, [adminPortal])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleEditChange = (e) => {
    const { name, value } = e.target
    setEditForm((prev) => ({ ...prev, [name]: value }))
  }

  const addItem = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || form.price === '' || form.quantity === '') return

    try {
      const token = localStorage.getItem('adminToken')
      const res = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/v1/foodcards`,
        {
          name: form.name.trim(),
          price: Number(form.price),
          quantity: Number(form.quantity),
          category: form.category,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      if (res.status === 201 || res.status === 200) {
        const created = res.data?.data
        if (created) {
          setMenu((prev) => [created, ...prev])
        }
        setForm({ name: '', price: '', quantity: '', category: form.category })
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
        setMenu((prev) => prev.filter((item) => item._id !== id))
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
      category: item.category,
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({ name: '', price: '', quantity: '', category: 'Breakfast' })
  }

  const saveEdit = async (id) => {
    if (!editForm.name.trim() || editForm.price === '' || editForm.quantity === '') return
    try {
      const token = localStorage.getItem('adminToken')
      const res = await axios.put(
        `${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${id}`,
        {
          name: editForm.name.trim(),
          price: Number(editForm.price),
          quantity: Number(editForm.quantity),
          category: editForm.category,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      if (res.status === 200) {
        const updated = res.data?.data
        if (updated) {
          setMenu((prev) => prev.map((item) => (item._id === id ? updated : item)))
        }
        cancelEdit()
      }
    } catch (err) {
      console.log(err)
    }
  }

  return (
    <section className="bg-gradient-to-b from-amber-50 to-white py-16">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div
          className={`grid gap-10 ${
            showAdmin ? 'lg:grid-cols-[1.1fr_0.9fr] lg:items-start' : 'grid-cols-1'
          }`}
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Canteen Menu</p>
            <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
              Fresh meals
            </h1>

            <div className="mt-8 grid justify-items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {isLoading && <p className="text-sm text-slate-500">Loading menu...</p>}
              {error && <p className="text-sm text-rose-600">{error}</p>}
              {!isLoading && !error && menu.length === 0 && (
                <p className="text-sm text-slate-500">No menu items yet.</p>
              )}
              {menu.map((item) => {
                const itemId = item._id ?? item.id
                const isEditing = showAdmin && editingId === itemId
                return (
                  <div
                    key={itemId}
                    className="group relative w-full max-w-[220px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-100/80 blur-2xl" />
                    {isEditing ? (
                      <div className="space-y-3 pt-1">
                        <div>
                          <label className="text-xs font-semibold text-slate-600">Item name</label>
                          <input
                            name="name"
                            value={editForm.name}
                            onChange={handleEditChange}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600">Price (₹)</label>
                          <input
                            name="price"
                            type="number"
                            value={editForm.price}
                            onChange={handleEditChange}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600">Category</label>
                          <select
                            name="category"
                            value={editForm.category}
                            onChange={handleEditChange}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                          >
                            <option>Breakfast</option>
                            <option>Lunch</option>
                            <option>Dinner</option>
                            <option>Snacks</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-600">Quantity</label>
                          <input
                            name="quantity"
                            type="number"
                            min="0"
                            value={editForm.quantity}
                            onChange={handleEditChange}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                          />
                        </div>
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
                        <div className="relative z-10 overflow-hidden rounded-xl border border-slate-200">
                          <div className="flex items-center justify-between bg-slate-900 px-2.5 py-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-white/90">
                              {item.category || 'Other'}
                            </span>
                            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                              {(item.rating ?? 0).toFixed(1)}
                            </span>
                          </div>
                          <div className="bg-white px-3 py-2.5">
                            <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                            <p  className="mt-1 text-xs text-slate-500  ">Qty: {Number(item.quantity ?? 0)}</p>
                            <div className="mt-2 flex items-end justify-between border-t border-dashed border-slate-200 pt-2">
                              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Price</span>
                              <p className="text-base font-extrabold text-amber-600">₹{item.price}</p>
                            </div>
                          </div>
                        </div>

                        <span className="sr-only">
                          {item.category || 'Other'} rating {(item.rating ?? 0).toFixed(1)}
                        </span>

                        {showAdmin && (
                          <div className="mt-2 flex gap-2 border-t border-slate-100 pt-2">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(itemId)}
                              className="rounded-full border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {showAdmin && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Admin Menu Update</h2>
              <p className="mt-2 text-sm text-slate-600">Add new items for today’s canteen menu.</p>

              <form className="mt-5 space-y-4" onSubmit={addItem}>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Item name</label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g., Paneer Wrap"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Price (₹)</label>
                  <input
                    name="price"
                    type="number"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="e.g., 60"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Category</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                  >
                    <option>Breakfast</option>
                    <option>Lunch</option>
                    <option>Dinner</option>
                    <option>Snacks</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Quantity</label>
                  <input
                    name="quantity"
                    type="number"
                    min="0"
                    value={form.quantity}
                    onChange={handleChange}
                    placeholder="e.g., 20"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Add item
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default HeroSection
