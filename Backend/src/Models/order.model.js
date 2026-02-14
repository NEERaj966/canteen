import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    foodCard: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodCard',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'Other',
      trim: true,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    lineTotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
)

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'At least one order item is required',
      },
    },
    paymentMethod: {
      type: String,
      enum: ['online'],
      default: 'online',
    },
    onlineMode: {
      type: String,
      enum: ['upi', 'card', ''],
      default: '',
    },
    paidOnline: {
      type: Boolean,
      default: true,
    },
    paymentProvider: {
      type: String,
      enum: ['manual', 'razorpay'],
      default: 'manual',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'paid',
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    tax: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Placed', 'Preparing', 'Ready', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
    statusTimeline: {
      type: [
        {
          status: {
            type: String,
            enum: ['Placed', 'Preparing', 'Ready', 'Delivered', 'Cancelled'],
            required: true,
          },
          at: {
            type: Date,
            default: Date.now,
          },
          note: {
            type: String,
            default: '',
            trim: true,
          },
          by: {
            type: String,
            enum: ['system', 'admin', 'user'],
            default: 'system',
          },
        },
      ],
      default: [],
    },
    etaMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    etaAt: {
      type: Date,
    },
  },
  { timestamps: true },
)

export const Order = mongoose.model('Order', orderSchema)
