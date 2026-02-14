import { Router } from 'express'
import { getStockLogs } from '../Controllers/StockLog.controller.js'
import { verifyJWTForAdmin } from '../Middleware/auth.middleware.js'

const router = Router()

router.route('/logs').get(verifyJWTForAdmin, getStockLogs)

export default router
