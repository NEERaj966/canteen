import { Router } from 'express'
import {
  createOrder,
  createRazorpayOrder,
  verifyRazorpayPayment,
  getMyOrders,
  getAllOrdersForAdmin,
  updateOrderStatus,
  getReportsForAdmin,
  getAnalyticsForAdmin,
} from '../Controllers/Order.controller.js'
import { verifyJWTForUser, verifyJWTForAdmin } from '../Middleware/auth.middleware.js'

const router = Router()

router.route('/').post(verifyJWTForUser, createOrder)
router.route('/razorpay/order').post(verifyJWTForUser, createRazorpayOrder)
router.route('/razorpay/verify').post(verifyJWTForUser, verifyRazorpayPayment)
router.route('/my').get(verifyJWTForUser, getMyOrders)
router.route('/admin').get(verifyJWTForAdmin, getAllOrdersForAdmin)
router.route('/admin/reports').get(verifyJWTForAdmin, getReportsForAdmin)
router.route('/admin/analytics').get(verifyJWTForAdmin, getAnalyticsForAdmin)
router.route('/admin/:id/status').patch(verifyJWTForAdmin, updateOrderStatus)

export default router
