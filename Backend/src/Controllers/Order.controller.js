import mongoose from 'mongoose'
import { createHmac } from 'crypto'
import Razorpay from 'razorpay'
import { Order } from '../Models/order.model.js'
import { FoodCard } from '../Models/foodcard.model.js'
import { StockLog } from '../Models/StockLog.model.js'
import { asyncHandler } from '../utills/AsyncHanddler.js'
import { ApiError } from '../utills/ApiError.js'
import { ApiResponse } from '../utills/ApiResponse.js'

const TAX_RATE = 0.05
const ORDER_STATUSES = ['Placed', 'Preparing', 'Ready', 'Delivered', 'Cancelled']

const normalizeCartItem = (item) => {
  const foodCardId = item?.foodCardId || item?.foodCard || item?.id
  const quantity = Number(item?.quantity || 0)
  return { foodCardId, quantity }
}

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) {
    throw new ApiError(500, 'Razorpay is not configured on the server')
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret })
}

const prepareOrderPayload = async ({ customerName, customerPhone, items, paymentMethod = 'online', onlineMode = '' }) => {

  if (!customerName?.trim() || !customerPhone?.trim()) {
    throw new ApiError(400, 'Customer name and phone are required')
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'At least one item is required')
  }

  const normalizedItems = items.map(normalizeCartItem)
  const invalidItem = normalizedItems.find(
    (item) => !item.foodCardId || !mongoose.Types.ObjectId.isValid(item.foodCardId) || item.quantity < 1,
  )

  if (invalidItem) {
    throw new ApiError(400, 'Invalid order items')
  }

  const uniqueIds = [...new Set(normalizedItems.map((item) => item.foodCardId.toString()))]
  const foodCards = await FoodCard.find({ _id: { $in: uniqueIds } })

  if (foodCards.length !== uniqueIds.length) {
    throw new ApiError(404, 'Some food items were not found')
  }

  const requestedQuantityById = normalizedItems.reduce((acc, item) => {
    const key = item.foodCardId.toString()
    acc.set(key, (acc.get(key) || 0) + item.quantity)
    return acc
  }, new Map())

  const foodMap = new Map(foodCards.map((food) => [food._id.toString(), food]))
  for (const [foodId, requestedQuantity] of requestedQuantityById.entries()) {
    const food = foodMap.get(foodId)
    const availableQuantity = Number(food?.quantity ?? 0)

    if (!food?.isAvailable || availableQuantity <= 0) {
      throw new ApiError(400, `${food?.name || 'Item'} is out of stock`)
    }

    if (requestedQuantity > availableQuantity) {
      throw new ApiError(400, `Only ${availableQuantity} quantity left for ${food?.name || 'item'}`)
    }
  }

  const orderItems = normalizedItems.map((item) => {
    const food = foodMap.get(item.foodCardId.toString())
    const unitPrice = Number(food.price || 0)
    return {
      foodCard: food._id,
      name: food.name,
      category: food.category || 'Other',
      unitPrice,
      quantity: item.quantity,
      lineTotal: unitPrice * item.quantity,
    }
  })

  const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0)
  const tax = Number((subtotal * TAX_RATE).toFixed(2))
  const total = Number((subtotal + tax).toFixed(2))

  const normalizedPaymentMethod = paymentMethod === 'online' ? 'online' : 'online'
  const normalizedOnlineMode = onlineMode === 'card' ? 'card' : 'upi'

  return {
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    items: orderItems,
    paymentMethod: normalizedPaymentMethod,
    onlineMode: normalizedOnlineMode,
    subtotal,
    tax,
    total,
    requestedQuantityById,
    foodMap,
  }
}

const createOrder = asyncHandler(async (req, res) => {
  const orderPayload = await prepareOrderPayload(req.body)

  const created = await Order.create({
    user: req.user?._id,
    customerName: orderPayload.customerName,
    customerPhone: orderPayload.customerPhone,
    items: orderPayload.items,
    paymentMethod: orderPayload.paymentMethod,
    onlineMode: orderPayload.onlineMode,
    paidOnline: true,
    paymentProvider: 'manual',
    paymentStatus: 'paid',
    subtotal: orderPayload.subtotal,
    tax: orderPayload.tax,
    total: orderPayload.total,
    status: 'Placed',
    statusTimeline: [
      {
        status: 'Placed',
        at: new Date(),
        note: 'Order placed',
        by: 'user',
      },
    ],
  })

  const stockUpdates = [...orderPayload.requestedQuantityById.entries()].map(([foodId, requestedQuantity]) => {
    const food = orderPayload.foodMap.get(foodId)
    const availableQuantity = Number(food?.quantity ?? 0)
    const remainingQuantity = availableQuantity - requestedQuantity

    return {
      updateOne: {
        filter: { _id: foodId },
        update: {
          $inc: { quantity: -requestedQuantity },
          $set: { isAvailable: remainingQuantity > 0 },
        },
      },
    }
  })

  if (stockUpdates.length > 0) {
    await FoodCard.bulkWrite(stockUpdates)
  }

  const stockLogs = [...orderPayload.requestedQuantityById.entries()].map(([foodId, requestedQuantity]) => {
    const food = orderPayload.foodMap.get(foodId)
    const before = Number(food?.quantity ?? 0)
    const after = before - requestedQuantity
    return {
      foodCard: foodId,
      delta: -requestedQuantity,
      quantityBefore: before,
      quantityAfter: after,
      changeType: 'order_place',
      reason: 'Order placed',
      order: created._id,
      user: req.user?._id,
    }
  })

  if (stockLogs.length > 0) {
    await StockLog.insertMany(stockLogs)
  }

  return res.status(201).json(new ApiResponse(201, created, 'Order placed successfully'))
})

const createRazorpayOrder = asyncHandler(async (req, res) => {
  const orderPayload = await prepareOrderPayload(req.body)
  const razorpay = getRazorpayClient()
  const amount = Math.round(orderPayload.total * 100)

  const razorpayOrder = await razorpay.orders.create({
    amount,
    currency: 'INR',
    receipt: `receipt_${Date.now()}`,
    notes: {
      customerName: orderPayload.customerName,
      customerPhone: orderPayload.customerPhone,
    },
  })

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        total: orderPayload.total,
      },
      'Razorpay order created',
    ),
  )
})

const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, 'Payment verification details are required')
  }

  if (!process.env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(500, 'Razorpay is not configured on the server')
  }

  const generatedSignature = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex')

  if (generatedSignature !== razorpay_signature) {
    throw new ApiError(400, 'Payment verification failed')
  }

  const existing = await Order.findOne({ razorpayPaymentId: razorpay_payment_id })
  if (existing) {
    return res.status(200).json(new ApiResponse(200, existing, 'Order already processed'))
  }

  const orderPayload = await prepareOrderPayload(req.body)

  const created = await Order.create({
    user: req.user?._id,
    customerName: orderPayload.customerName,
    customerPhone: orderPayload.customerPhone,
    items: orderPayload.items,
    paymentMethod: orderPayload.paymentMethod,
    onlineMode: orderPayload.onlineMode,
    paidOnline: true,
    paymentProvider: 'razorpay',
    paymentStatus: 'paid',
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
    subtotal: orderPayload.subtotal,
    tax: orderPayload.tax,
    total: orderPayload.total,
    status: 'Placed',
    statusTimeline: [
      {
        status: 'Placed',
        at: new Date(),
        note: 'Order placed',
        by: 'user',
      },
    ],
  })

  const stockUpdates = [...orderPayload.requestedQuantityById.entries()].map(([foodId, requestedQuantity]) => {
    const food = orderPayload.foodMap.get(foodId)
    const availableQuantity = Number(food?.quantity ?? 0)
    const remainingQuantity = availableQuantity - requestedQuantity

    return {
      updateOne: {
        filter: { _id: foodId },
        update: {
          $inc: { quantity: -requestedQuantity },
          $set: { isAvailable: remainingQuantity > 0 },
        },
      },
    }
  })

  if (stockUpdates.length > 0) {
    await FoodCard.bulkWrite(stockUpdates)
  }

  const stockLogs = [...orderPayload.requestedQuantityById.entries()].map(([foodId, requestedQuantity]) => {
    const food = orderPayload.foodMap.get(foodId)
    const before = Number(food?.quantity ?? 0)
    const after = before - requestedQuantity
    return {
      foodCard: foodId,
      delta: -requestedQuantity,
      quantityBefore: before,
      quantityAfter: after,
      changeType: 'order_place',
      reason: 'Razorpay order placed',
      order: created._id,
      user: req.user?._id,
    }
  })

  if (stockLogs.length > 0) {
    await StockLog.insertMany(stockLogs)
  }

  return res.status(201).json(new ApiResponse(201, created, 'Order placed successfully'))
})

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user?._id }).sort({ createdAt: -1 })
  return res.status(200).json(new ApiResponse(200, orders, 'My orders fetched'))
})

const getAllOrdersForAdmin = asyncHandler(async (req, res) => {
  const orders = await Order.find()
    .populate('user', 'fullname email')
    .sort({ createdAt: -1 })

  return res.status(200).json(new ApiResponse(200, orders, 'All orders fetched'))
})

const getReportsForAdmin = asyncHandler(async (req, res) => {
  // Overall totals
  const totalsPromise = Order.aggregate([
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalSales: { $sum: { $ifNull: ['$total', 0] } },
        totalSubtotal: { $sum: { $ifNull: ['$subtotal', 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        totalOrders: 1,
        totalSales: 1,
        avgOrder: { $cond: [{ $eq: ['$totalOrders', 0] }, 0, { $divide: ['$totalSales', '$totalOrders'] }] },
      },
    },
  ])

  // Top items by quantity and revenue
  const topItemsPromise = Order.aggregate([
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.name',
        qty: { $sum: { $ifNull: ['$items.quantity', 0] } },
        rev: { $sum: { $ifNull: ['$items.lineTotal', 0] } },
      },
    },
    { $sort: { qty: -1, rev: -1 } },
    { $limit: 20 },
    {
      $project: {
        _id: 0,
        name: '$_id',
        qty: 1,
        rev: 1,
      },
    },
  ])

  // Sales by category
  const salesByCategoryPromise = Order.aggregate([
    { $unwind: '$items' },
    {
      $group: {
        _id: { $ifNull: ['$items.category', 'Other'] },
        rev: { $sum: { $ifNull: ['$items.lineTotal', 0] } },
      },
    },
    { $sort: { rev: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id',
        rev: 1,
      },
    },
  ])

  // Daily sales
  const dailyPromise = Order.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        sales: { $sum: { $ifNull: ['$total', 0] } },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: '$_id',
        sales: 1,
        orders: 1,
      },
    },
  ])

  const [totalsRes, topItemsRes, salesByCategoryRes, dailyRes] = await Promise.all([
    totalsPromise,
    topItemsPromise,
    salesByCategoryPromise,
    dailyPromise,
  ])

  const totals = totalsRes[0] || { totalOrders: 0, totalSales: 0, avgOrder: 0 }
  const topItems = topItemsRes || []
  const salesByCategory = salesByCategoryRes || []
  const daily = dailyRes || []

  return res.status(200).json(
    new ApiResponse(200, { totals, topItems, salesByCategory, daily }, 'Reports generated successfully'),
  )
})

const getAnalyticsForAdmin = asyncHandler(async (req, res) => {
  const salesByDayPromise = Order.aggregate([
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        sales: { $sum: { $ifNull: ['$total', 0] } },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        date: '$_id',
        sales: 1,
        orders: 1,
      },
    },
  ])

  const salesByHourPromise = Order.aggregate([
    {
      $group: {
        _id: { $hour: '$createdAt' },
        sales: { $sum: { $ifNull: ['$total', 0] } },
        orders: { $sum: 1 },
      },
    },
    { $sort: { orders: -1, sales: -1 } },
    {
      $project: {
        _id: 0,
        hour: '$_id',
        sales: 1,
        orders: 1,
      },
    },
  ])

  const topUsersPromise = Order.aggregate([
    {
      $group: {
        _id: '$user',
        orders: { $sum: 1 },
        sales: { $sum: { $ifNull: ['$total', 0] } },
      },
    },
    { $sort: { sales: -1, orders: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        userId: '$_id',
        name: '$user.fullname',
        email: '$user.email',
        orders: 1,
        sales: 1,
      },
    },
  ])

  const [salesByDay, salesByHour, topUsers] = await Promise.all([
    salesByDayPromise,
    salesByHourPromise,
    topUsersPromise,
  ])

  const peakHours = [...salesByHour].slice(0, 5)

  return res.status(200).json(
    new ApiResponse(
      200,
      { salesByDay, salesByHour, peakHours, topUsers },
      'Analytics generated successfully',
    ),
  )
})

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params
  const { status, etaMinutes, note } = req.body

  if (!ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid order status')
  }

  const order = await Order.findById(id)
  if (!order) {
    throw new ApiError(404, 'Order not found')
  }

  const statusChanged = order.status !== status

  if (statusChanged) {
    const requestedQuantityById = order.items.reduce((acc, item) => {
      const foodId = item?.foodCard?._id || item?.foodCard
      if (!foodId) return acc
      const key = foodId.toString()
      const qty = Number(item?.quantity || 0)
      if (qty > 0) {
        acc.set(key, (acc.get(key) || 0) + qty)
      }
      return acc
    }, new Map())

    if (status === 'Cancelled' && order.status !== 'Cancelled') {
      const uniqueIds = [...requestedQuantityById.keys()]
      const foodCards = await FoodCard.find({ _id: { $in: uniqueIds } })
      const foodMap = new Map(foodCards.map((food) => [food._id.toString(), food]))

      const stockUpdates = [...requestedQuantityById.entries()].map(([foodId, qty]) => ({
        updateOne: {
          filter: { _id: foodId },
          update: {
            $inc: { quantity: qty },
            $set: { isAvailable: true },
          },
        },
      }))

      if (stockUpdates.length > 0) {
        await FoodCard.bulkWrite(stockUpdates)
      }

      const stockLogs = [...requestedQuantityById.entries()].map(([foodId, qty]) => {
        const food = foodMap.get(foodId)
        const before = Number(food?.quantity ?? 0)
        const after = before + qty
        return {
          foodCard: foodId,
          delta: qty,
          quantityBefore: before,
          quantityAfter: after,
          changeType: 'order_cancel',
          reason: 'Order cancelled',
          order: order._id,
          admin: req.admin?._id,
          user: order.user,
        }
      })

      if (stockLogs.length > 0) {
        await StockLog.insertMany(stockLogs)
      }
    }

    if (order.status === 'Cancelled' && status !== 'Cancelled') {
      const uniqueIds = [...requestedQuantityById.keys()]
      const foodCards = await FoodCard.find({ _id: { $in: uniqueIds } })

      if (foodCards.length !== uniqueIds.length) {
        throw new ApiError(404, 'Some food items were not found')
      }

      const foodMap = new Map(foodCards.map((food) => [food._id.toString(), food]))
      for (const [foodId, requestedQuantity] of requestedQuantityById.entries()) {
        const food = foodMap.get(foodId)
        const availableQuantity = Number(food?.quantity ?? 0)

        if (!food?.isAvailable || availableQuantity <= 0) {
          throw new ApiError(400, `${food?.name || 'Item'} is out of stock`)
        }

        if (requestedQuantity > availableQuantity) {
          throw new ApiError(400, `Only ${availableQuantity} quantity left for ${food?.name || 'item'}`)
        }
      }

      const stockUpdates = [...requestedQuantityById.entries()].map(([foodId, requestedQuantity]) => {
        const food = foodMap.get(foodId)
        const availableQuantity = Number(food?.quantity ?? 0)
        const remainingQuantity = availableQuantity - requestedQuantity
      

        return {
          updateOne: {
            filter: { _id: foodId },
            update: {
              $inc: { quantity: -requestedQuantity },
              $set: { isAvailable: remainingQuantity > 0 },
            },
          },
        }
      })

      if (stockUpdates.length > 0) {
        await FoodCard.bulkWrite(stockUpdates)
      }
    }

    order.status = status
  }

  if (etaMinutes !== undefined) {
    const parsedEta = Number(etaMinutes)
    if (Number.isNaN(parsedEta) || parsedEta < 0) {
      throw new ApiError(400, 'ETA minutes must be a positive number')
    }
    order.etaMinutes = parsedEta
    order.etaAt = parsedEta > 0 ? new Date(Date.now() + parsedEta * 60 * 1000) : null
  }

  if (statusChanged) {
    order.statusTimeline = Array.isArray(order.statusTimeline) ? order.statusTimeline : []
    order.statusTimeline.push({
      status,
      at: new Date(),
      note: typeof note === 'string' ? note.trim() : '',
      by: 'admin',
    })
  }

  if (statusChanged || etaMinutes !== undefined) {
    await order.save()
  }

  return res.status(200).json(new ApiResponse(200, order, 'Order status updated'))
})

export {
  createOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getMyOrders,
  getAllOrdersForAdmin,
  updateOrderStatus,
  getReportsForAdmin,
  getAnalyticsForAdmin,
}
