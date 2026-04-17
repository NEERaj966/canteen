import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import jsPDF from 'jspdf'
import Footer from '../Componants/Footer'
import { OrderDataContext } from '../Context/OrderDataContext.js'
import { UserDataContext } from '../Context/UserDataContext.js'

const getStatusClass = (status) => {
  if (status === 'Delivered') return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (status === 'Ready') return 'border-cyan-200 bg-cyan-50 text-cyan-700'
  if (status === 'Preparing') return 'border-blue-200 bg-blue-50 text-blue-700'
  if (status === 'Cancelled') return 'border-rose-200 bg-rose-50 text-rose-700'
  return 'border-amber-200 bg-amber-50 text-amber-700'
}

const OrderPage = () => {
  const { cartItems, updateQuantity, removeFromCart, clearCart, subtotal } = useContext(OrderDataContext)
  const { user } = useContext(UserDataContext)

  const [customer, setCustomer] = useState({
    name: user?.fullname || user?.fullName || user?.name || '',
    phone: '',
  })
  const [isPlacing, setIsPlacing] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [orderSuccess, setOrderSuccess] = useState(null)
  const [myOrders, setMyOrders] = useState([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [reviewInputs, setReviewInputs] = useState({})
  const [reviewSubmitting, setReviewSubmitting] = useState({})

  const tax = useMemo(() => Number((subtotal * 0.05).toFixed(2)), [subtotal])
  const total = useMemo(() => subtotal + tax, [subtotal, tax])
  const isLoggedIn = Boolean(localStorage.getItem('token'))

  const fetchMyOrders = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      setMyOrders([])
      return
    }

    setIsLoadingOrders(true)
    setOrdersError('')
    try {
      const res = await axios.get(`${import.meta.env.VITE_BASE_URL}/api/v1/orders/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (res.status === 200) {
        setMyOrders(Array.isArray(res.data?.data) ? res.data.data : [])
      }
    } catch (err) {
      console.log(err)
      setOrdersError(err?.response?.data?.message || 'Unable to load your orders.')
    } finally {
      setIsLoadingOrders(false)
    }
  }, [])

  useEffect(() => {
    fetchMyOrders()
  }, [fetchMyOrders])

  const handleCustomerChange = (e) => {
    const { name, value } = e.target
    setCustomer((prev) => ({ ...prev, [name]: value }))
  }

  const updateReviewInput = (foodCardId, field, value) => {
    setReviewInputs((prev) => ({
      ...prev,
      [foodCardId]: {
        ...(prev[foodCardId] || {}),
        [field]: value,
      },
    }))
  }

  const submitReview = async (foodCardId) => {
    const token = localStorage.getItem('token')
    if (!token) {
      setCheckoutError('Please login first to submit a review.')
      return
    }

    const input = reviewInputs[foodCardId] || {}
    const rating = Number(input.rating)
    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      setCheckoutError('Please select a rating between 1 and 5.')
      return
    }

    setReviewSubmitting((prev) => ({ ...prev, [foodCardId]: true }))
    try {
      await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${foodCardId}/reviews`,
        {
          rating,
          comment: input.comment || '',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      updateReviewInput(foodCardId, 'comment', '')
    } catch (err) {
      console.log(err)
      setCheckoutError(err?.response?.data?.message || 'Unable to submit review.')
    } finally {
      setReviewSubmitting((prev) => ({ ...prev, [foodCardId]: false }))
    }
  }

  const downloadInvoice = (order) => {
    if (!order) return
    const doc = new jsPDF()
    const orderId = order._id || order.id
    let y = 16

    doc.setFontSize(16)
    doc.text('Canteen Invoice', 14, y)
    y += 8

    doc.setFontSize(10)
    doc.text(`Order ID: ${orderId}`, 14, y)
    y += 5
    doc.text(`Date: ${new Date(order.createdAt).toLocaleString()}`, 14, y)
    y += 5
    doc.text(`Customer: ${order.customerName || 'N/A'}`, 14, y)
    y += 5
    doc.text(`Phone: ${order.customerPhone || 'N/A'}`, 14, y)
    y += 8

    doc.setFontSize(11)
    doc.text('Items', 14, y)
    y += 6

    doc.setFontSize(10)
    ;(order.items || []).forEach((item) => {
      const line = `${item.name} x${item.quantity} - ₹${Number(item.lineTotal || 0).toFixed(2)}`
      doc.text(line, 14, y)
      y += 5
      if (y > 270) {
        doc.addPage()
        y = 16
      }
    })

    y += 4
    doc.text(`Subtotal: ₹${Number(order.subtotal || 0).toFixed(2)}`, 14, y)
    y += 5
    doc.text(`Tax: ₹${Number(order.tax || 0).toFixed(2)}`, 14, y)
    y += 5
    doc.text(`Total: ₹${Number(order.total || 0).toFixed(2)}`, 14, y)

    doc.save(`invoice_${orderId}.pdf`)
  }

  const handlePlaceOrder = async () => {
    setCheckoutError('')
    setOrderSuccess(null)

    if (cartItems.length === 0) {
      setCheckoutError('Your cart is empty.')
      return
    }

    if (!customer.name.trim() || !customer.phone.trim()) {
      setCheckoutError('Please fill name and phone.')
      return
    }

    setIsPlacing(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        setCheckoutError('Please login first to place your order.')
        return
      }

      const payload = {
        customerName: customer.name.trim(),
        customerPhone: customer.phone.trim(),
        paymentMethod: 'online',
        items: cartItems.map((item) => ({
          foodCardId: item.id,
          quantity: item.quantity,
        })),
      }

      const orderRes = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/api/v1/orders/razorpay/order`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      const orderData = orderRes.data?.data
      if (!orderData?.orderId || !orderData?.keyId) {
        throw new Error('Failed to create Razorpay order')
      }

      if (!window.Razorpay) {
        setCheckoutError('Razorpay SDK failed to load. Please try again.')
        return
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Canteen',
        description: 'Canteen order payment',
        order_id: orderData.orderId,
        prefill: {
          name: customer.name.trim(),
          contact: customer.phone.trim(),
        },
        notes: {
          itemsCount: String(payload.items.length),
        },
        modal: {
          ondismiss: () => {
            setIsPlacing(false)
          },
        },
        handler: async (response) => {
          try {
            const verifyRes = await axios.post(
              `${import.meta.env.VITE_BASE_URL}/api/v1/orders/razorpay/verify`,
              {
                ...payload,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              },
            )

            const createdOrder = verifyRes.data?.data

            setOrderSuccess({
              orderId: createdOrder?.id || createdOrder?._id,
              total: Number(createdOrder?.total || 0),
              paidOnline: createdOrder.paidOnline,
              status: createdOrder?.status || 'Placed',
            })
            clearCart()
            fetchMyOrders()
          } catch (err) {
            console.log(err)
            setCheckoutError(err?.response?.data?.message || 'Payment verified but order creation failed.')
          } finally {
            setIsPlacing(false)
          }
        },
      }

      const razorpay = new window.Razorpay(options)
      razorpay.on('payment.failed', (resp) => {
        console.log(resp)
        setCheckoutError(resp?.error?.description || 'Payment failed. Please try again.')
        setIsPlacing(false)
      })

      razorpay.open()
      return
    } catch (err) {
      console.log(err)
      setCheckoutError(err?.response?.data?.message || 'Unable to initiate payment. Try again.')
    } finally {
      setIsPlacing(false)
    }
  }

  return (
    <div className="bg-amber-50/40">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">Checkout</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Your order</h1>
        </div>

        {orderSuccess && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-800">Order placed successfully</p>
            <p className="mt-1 text-xs text-emerald-700">
              Order ID: {orderSuccess.orderId} | Amount: ₹{orderSuccess.total.toFixed(2)} | Payment:{' '}
              {orderSuccess.paidOnline ? 'Online' : 'Cash on delivery'} | Status: {orderSuccess.status}
            </p>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Cart items</h2>
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700"
              >
                Clear cart
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {cartItems.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center">
                  <p className="text-sm text-slate-600">No items in cart.</p>
                  <div className="mt-3 flex justify-center gap-2 text-xs">
                    <Link to="/breakfast" className="rounded-full border border-slate-200 px-3 py-1 hover:bg-slate-100">
                      Breakfast
                    </Link>
                    <Link to="/lunch" className="rounded-full border border-slate-200 px-3 py-1 hover:bg-slate-100">
                      Lunch
                    </Link>
                    <Link to="/dinner" className="rounded-full border border-slate-200 px-3 py-1 hover:bg-slate-100">
                      Dinner
                    </Link>
                  </div>
                </div>
              )}

              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  <div className="h-14 w-14 overflow-hidden rounded-lg bg-slate-100">
                    <img
                      src={
                        item.imageUrl ||
                        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80'
                      }
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">{item.category}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-700">₹{item.price}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="h-7 w-7 rounded-full border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-xs font-semibold text-slate-700">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="h-7 w-7 rounded-full border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    className="rounded-full border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Payment & delivery</h2>

            <div className="mt-4 space-y-3">
              <input
                name="name"
                value={customer.name}
                onChange={handleCustomerChange}
                placeholder="Full name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
              <input
                name="phone"
                value={customer.phone}
                onChange={handleCustomerChange}
                placeholder="Phone number"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Payment</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">Razorpay Checkout</p>
              <p className="mt-1 text-xs text-slate-500">Payment options will be selected on Razorpay.</p>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span>Tax (5%)</span>
                <span>₹{tax.toFixed(2)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
                <span>Total</span>
                <span>₹{total.toFixed(2)}</span>
              </div>
            </div>

            {checkoutError && <p className="mt-3 text-xs font-semibold text-rose-600">{checkoutError}</p>}

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={isPlacing}
              className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {isPlacing ? 'Processing...' : 'Pay with Razorpay'}
            </button>
          </div>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Order tracking</p>
              <h2 className="text-lg font-semibold text-slate-900">My order status</h2>
            </div>
            {isLoggedIn && (
              <button
                type="button"
                onClick={fetchMyOrders}
                className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Refresh
              </button>
            )}
          </div>

          {!isLoggedIn ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
              Login to see your order status details.
            </div>
          ) : isLoadingOrders ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              Loading your orders...
            </div>
          ) : ordersError ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
              {ordersError}
            </div>
          ) : myOrders.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
              No orders found yet. Place an order to track it here.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {myOrders.map((order) => {
                const timeline = Array.isArray(order.statusTimeline)
                  ? [...order.statusTimeline].sort((a, b) => new Date(a.at) - new Date(b.at))
                  : []
                const etaLabel = order.etaAt
                  ? `ETA: ${new Date(order.etaAt).toLocaleTimeString()}`
                  : order.etaMinutes
                    ? `ETA: ${order.etaMinutes} min`
                    : ''

                return (
                  <article
                    key={order._id || order.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Order #{order._id || order.id}</p>
                        <p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>
                      </div>
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        <span
                          className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(order.status)}`}
                        >
                          {order.status || 'Placed'}
                        </span>
                        {etaLabel && <span className="text-xs font-semibold text-slate-600">{etaLabel}</span>}
                        <button
                          type="button"
                          onClick={() => downloadInvoice(order)}
                          className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Download invoice
                        </button>
                      </div>
                    </div>

                    {timeline.length > 0 && (
                      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Timeline</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {timeline.map((entry, idx) => (
                            <span
                              key={`${entry.status}-${idx}`}
                              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                            >
                              {entry.status} · {new Date(entry.at).toLocaleTimeString()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                      <div className="rounded-lg bg-slate-50 px-3 py-2">
                        <p className="text-slate-500">Phone</p>
                        <p className="font-semibold text-slate-900">{order.customerPhone || 'N/A'}</p>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-3 py-2">
                        <p className="text-slate-500">Payment</p>
                      <p className="font-semibold text-slate-900">
                        {order.paidOnline
                          ? order.paymentProvider === 'razorpay'
                            ? 'Online (Razorpay)'
                            : `Online (${order.onlineMode?.toUpperCase() || 'N/A'})`
                          : 'COD'}
                      </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 px-3 py-2">
                        <p className="text-slate-500">Total</p>
                        <p className="font-semibold text-slate-900">₹{Number(order.total || 0).toFixed(2)}</p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-lg border border-slate-200">
                      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                        Items
                      </div>
                      <div className="space-y-3 p-3">
                        {(order.items || []).map((item, index) => {
                          const foodId = item.foodCard
                          const reviewInput = reviewInputs[foodId] || {}
                          const isDelivered = order.status === 'Delivered'

                          return (
                            <div key={`${order._id || order.id}-${item.foodCard || index}`}>
                              <div className="flex items-center justify-between text-xs">
                                <div>
                                  <p className="font-semibold text-slate-900">{item.name}</p>
                                  <p className="text-slate-500">{item.category}</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-semibold text-slate-900">x{item.quantity}</p>
                                  <p className="text-slate-500">₹{Number(item.lineTotal || 0).toFixed(2)}</p>
                                </div>
                              </div>

                              {isDelivered && foodId && (
                                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    Rate & review
                                  </p>
                                  <div className="mt-2 flex items-center gap-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <button
                                        key={`${foodId}-${star}`}
                                        type="button"
                                        onClick={() => updateReviewInput(foodId, 'rating', star)}
                                        className={`text-base leading-none ${
                                          Number(reviewInput.rating) >= star ? 'text-amber-500' : 'text-slate-300'
                                        }`}
                                      >
                                        ★
                                      </button>
                                    ))}
                                  </div>
                                  <textarea
                                    value={reviewInput.comment || ''}
                                    onChange={(e) => updateReviewInput(foodId, 'comment', e.target.value)}
                                    placeholder="Share your feedback (optional)"
                                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-amber-400 focus:outline-none"
                                    rows={2}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => submitReview(foodId)}
                                    disabled={Boolean(reviewSubmitting[foodId])}
                                    className="mt-2 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                                  >
                                    {reviewSubmitting[foodId] ? 'Saving...' : 'Submit review'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </section>
      <Footer />
    </div>
  )
}

export default OrderPage
