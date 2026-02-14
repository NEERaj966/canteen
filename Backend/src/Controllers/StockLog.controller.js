import mongoose from 'mongoose'
import { StockLog } from '../Models/StockLog.model.js'
import { asyncHandler } from '../utills/AsyncHanddler.js'
import { ApiError } from '../utills/ApiError.js'
import { ApiResponse } from '../utills/ApiResponse.js'

const getStockLogs = asyncHandler(async (req, res) => {
  const { foodCardId, page = 1, limit = 20, from, to } = req.query

  const parsedPage = Math.max(Number(page) || 1, 1)
  const parsedLimit = Math.min(Math.max(Number(limit) || 20, 1), 100)

  if (foodCardId && !mongoose.Types.ObjectId.isValid(foodCardId)) {
    throw new ApiError(400, 'Invalid food card id')
  }

  const filter = {}
  if (foodCardId) {
    filter.foodCard = foodCardId
  }

  if (from || to) {
    filter.createdAt = {}
    if (from) {
      const fromDate = new Date(from)
      if (!Number.isNaN(fromDate.getTime())) {
        filter.createdAt.$gte = fromDate
      }
    }
    if (to) {
      const toDate = new Date(to)
      if (!Number.isNaN(toDate.getTime())) {
        filter.createdAt.$lte = toDate
      }
    }
  }

  const [items, total] = await Promise.all([
    StockLog.find(filter)
      .populate('foodCard', 'name category')
      .populate('admin', 'fullname email')
      .populate('user', 'fullname email')
      .sort({ createdAt: -1 })
      .skip((parsedPage - 1) * parsedLimit)
      .limit(parsedLimit),
    StockLog.countDocuments(filter),
  ])

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        items,
        total,
        page: parsedPage,
        limit: parsedLimit,
      },
      'Stock logs fetched',
    ),
  )
})

export { getStockLogs }
