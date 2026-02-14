import React, { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'

const changeTypeLabel = {
  order_place: 'Order placed',
  order_cancel: 'Order cancelled',
  manual_update: 'Manual update',
  admin_create: 'Admin create',
}

const changeTypeClass = {
  order_place: 'text-rose-700 bg-rose-50 border-rose-200',
  order_cancel: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  manual_update: 'text-amber-700 bg-amber-50 border-amber-200',
  admin_create: 'text-slate-700 bg-slate-50 border-slate-200',
}

const AdminStockLogs = () => {
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [foodCardId, setFoodCardId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const totalPages = useMemo(() => Math.max(Math.ceil(total / limit), 1), [total, limit])

  const fetchLogs = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const token = localStorage.getItem('adminToken')
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('limit', String(limit))
      if (foodCardId.trim()) params.set('foodCardId', foodCardId.trim())
      if (fromDate) params.set('from', fromDate)
      if (toDate) params.set('to', toDate)

      const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/stock/logs?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 200) {
        setLogs(res.data?.data?.items || [])
        setTotal(Number(res.data?.data?.total || 0))
      }
    } catch (err) {
      console.log(err)
      setError(err?.response?.data?.message || 'Unable to load stock logs.')
    } finally {
      setIsLoading(false)
    }
  }, [page, limit, foodCardId, fromDate, toDate])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleReset = () => {
    setFoodCardId('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const handleFilterSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchLogs()
  }

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-b from-amber-50 to-white py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Inventory Logs</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">Stock movement history</h1>
          <p className="mt-2 text-sm text-slate-600">
            Track every stock change: orders, cancellations, and admin updates.
          </p>
        </div>
      </section>

      <section className="py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <form onSubmit={handleFilterSubmit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3 md:grid-cols-4">
              <div>
                <label className="text-xs font-semibold text-slate-600">Food Item ID</label>
                <input
                  value={foodCardId}
                  onChange={(e) => setFoodCardId(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">From</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">To</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Page Size</label>
                <select
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="submit"
                className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Apply filters
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Reset
              </button>
            </div>
          </form>

          <div className="mt-6">
            {isLoading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-sm text-slate-600">Loading stock logs...</p>
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
                <p className="text-sm font-semibold text-rose-700">{error}</p>
              </div>
            ) : logs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">No stock logs found.</p>
                <p className="mt-1 text-xs text-slate-500">Try adjusting filters or dates.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => {
                  const food = log.foodCard || {}
                  const admin = log.admin || {}
                  const user = log.user || {}
                  const delta = Number(log.delta || 0)
                  const deltaSign = delta > 0 ? '+' : ''
                  const changeClass = changeTypeClass[log.changeType] || 'text-slate-700 bg-slate-50 border-slate-200'

                  return (
                    <article key={log._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{food.name || 'Unknown item'}</p>
                          <p className="text-xs text-slate-500">{food.category || 'Uncategorized'}</p>
                          <p className="mt-1 text-xs text-slate-500">{new Date(log.createdAt).toLocaleString()}</p>
                        </div>
                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${changeClass}`}>
                          {changeTypeLabel[log.changeType] || log.changeType}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <p className="text-slate-500">Change</p>
                          <p className="font-semibold text-slate-900">{deltaSign}{delta}</p>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <p className="text-slate-500">Before → After</p>
                          <p className="font-semibold text-slate-900">
                            {log.quantityBefore} → {log.quantityAfter}
                          </p>
                        </div>
                        <div className="rounded-lg bg-slate-50 px-3 py-2">
                          <p className="text-slate-500">Order</p>
                          <p className="font-semibold text-slate-900">{log.order ? String(log.order).slice(-6) : 'N/A'}</p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                        <span>Reason: <strong className="text-slate-900">{log.reason || '—'}</strong></span>
                        {admin.email && <span>Admin: <strong className="text-slate-900">{admin.fullname || admin.email}</strong></span>}
                        {user.email && <span>User: <strong className="text-slate-900">{user.fullname || user.email}</strong></span>}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages} · Total {total} logs
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page <= 1}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                disabled={page >= totalPages}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AdminStockLogs
