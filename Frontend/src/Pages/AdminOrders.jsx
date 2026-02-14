import React, { useEffect, useState } from 'react'
import axios from 'axios'

const ORDER_STATUSES = ['Placed', 'Preparing', 'Ready', 'Delivered', 'Cancelled']

const AdminOrders = () => {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState('')
  const [minimizedOrders, setMinimizedOrders] = useState({})
  const [etaMinutesByOrder, setEtaMinutesByOrder] = useState({})

  useEffect(() => {
    const fetchOrders = async () => {
      setIsLoading(true)
      setError('')

      try {
        const token = localStorage.getItem('adminToken')
        const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/orders/admin`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (res.status === 200) {
          setOrders(res.data?.data ?? [])
        }
      } catch (err) {
        console.log(err)
        setError(err?.response?.data?.message || 'Unable to load orders.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchOrders()
  }, [])

  const handleStatusUpdate = async (orderId, status) => {
    setUpdatingOrderId(orderId)
    try {
      const token = localStorage.getItem('adminToken')
      const etaMinutes = etaMinutesByOrder[orderId]
      const res = await axios.patch(
        `${import.meta.env.VITE_BASE_URL}/api/v1/orders/admin/${orderId}/status`,
        {
          status,
          ...(etaMinutes !== undefined && etaMinutes !== '' ? { etaMinutes: Number(etaMinutes) } : {}),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      if (res.status === 200) {
        const updatedOrder = res.data?.data
        setOrders((prev) =>
          prev.map((order) =>
            (order._id || order.id) === (updatedOrder?._id || updatedOrder?.id)
              ? updatedOrder
              : order,
          ),
        )
      }
    } catch (err) {
      console.log(err)
    } finally {
      setUpdatingOrderId('')
    }
  }

  const toggleMinimize = (orderId) => {
    setMinimizedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }))
  }

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-b from-amber-50 to-white py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Admin Orders</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">All customer orders</h1>
          <p className="mt-2 text-sm text-slate-600">Monitor every placed order and update status in real-time.</p>
        </div>
      </section>

      <section className="py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm text-slate-600">Loading orders...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
              <p className="text-sm font-semibold text-rose-700">{error}</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">No orders yet.</p>
              <p className="mt-1 text-xs text-slate-500">Orders placed by users will show up here.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const orderId = order._id || order.id
                const isMinimized = Boolean(minimizedOrders[orderId])

                return (
                  <article key={orderId} className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500">Customer</p>
                        <p className="text-sm font-semibold text-slate-900">{order.customerName || 'N/A'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleMinimize(orderId)}
                        className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {isMinimized ? 'Expand' : 'Minimize'}
                      </button>
                    </div>

                    {!isMinimized && (
                      <>
                        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-slate-900">Order #{orderId}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {new Date(order.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                            <div className="rounded-lg bg-slate-50 px-3 py-2">
                              <p className="text-slate-500">Phone</p>
                              <p className="font-semibold text-slate-900">{order.customerPhone || 'N/A'}</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 px-3 py-2">
                              <p className="text-slate-500">Payment</p>
                              <p className="font-semibold text-slate-900">
                                {order.paidOnline ? `Online (${order.onlineMode?.toUpperCase() || 'N/A'})` : 'COD'}
                              </p>
                            </div>
                            <div className="rounded-lg bg-slate-50 px-3 py-2">
                              <p className="text-slate-500">Total</p>
                              <p className="font-semibold text-slate-900">₹{Number(order.total || 0).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="mt-2 rounded-xl border border-slate-200">
                      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Ordered items
                      </div>
                      <div className="space-y-2 p-2">
                        {(order.items || []).map((item, index) => (
                          <div
                            key={`${orderId}-${item.foodCard || index}`}
                            className="flex items-center justify-between rounded-lg bg-white px-2 py-1.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-slate-900">{item.name}</p>
                              <p className="text-slate-500">{item.category}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-slate-900">x{item.quantity}</p>
                              <p className="text-slate-500">
                                ₹{Number(item.unitPrice || 0).toFixed(2)} each
                              </p>
                              <p className="font-semibold text-slate-900">
                                ₹{Number(item.lineTotal || 0).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {!isMinimized && (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600">Status:</span>
                        {ORDER_STATUSES.map((status) => {
                          const active = order.status === status
                          return (
                            <button
                              key={`${orderId}-${status}`}
                              type="button"
                              onClick={() => handleStatusUpdate(orderId, status)}
                              disabled={updatingOrderId === orderId}
                              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                active
                                  ? 'bg-slate-900 text-white'
                                  : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
                              } disabled:opacity-60`}
                            >
                              {status}
                            </button>
                          )
                        })}
                        <div className="ml-auto flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={etaMinutesByOrder[orderId] ?? ''}
                            onChange={(e) =>
                              setEtaMinutesByOrder((prev) => ({
                                ...prev,
                                [orderId]: e.target.value,
                              }))
                            }
                            placeholder="ETA (min)"
                            className="w-24 rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-700 focus:border-amber-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(orderId, order.status)}
                            disabled={updatingOrderId === orderId}
                            className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                          >
                            Update ETA
                          </button>
                        </div>
                      </div>
                    )}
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

export default AdminOrders
