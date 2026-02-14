import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}))

app.use(express.json({limit: "16kb"}))
app.use(express.urlencoded({extended: true, limit: "16kb"}))
app.use(express.static("public"))
app.use(cookieParser())


//routers

import userRouter from './routes/UserRoutes.js'
import adminRouter from './routes/AdminRoutes.js'
import foodCardRouter from './routes/FoodCardRoutes.js'
import feedbackRouter from './routes/FeedbackRoutes.js'
import orderRouter from './routes/OrderRoutes.js'
import stockRouter from './routes/StockRoutes.js'


// //routes declaration

app.use("/api/v1/users", userRouter)
app.use("/api/v1/admins", adminRouter)
app.use("/api/v1/foodcards", foodCardRouter)
app.use("/api/v1/feedback", feedbackRouter)
app.use("/api/v1/orders", orderRouter)
app.use("/api/v1/stock", stockRouter)

export {
    app
}
