import { FoodCard } from '../Models/foodcard.model.js'
import { StockLog } from '../Models/StockLog.model.js'
import { asyncHandler } from '../utills/AsyncHanddler.js'
import { ApiError } from '../utills/ApiError.js'
import { ApiResponse } from '../utills/ApiResponse.js'
import { uploadOnCloudinary } from '../utills/cloudinary.js'

const createFoodCard = asyncHandler(async (req, res) => {
    const { name, price, quantity, category, description, imageUrl, isAvailable, rating } = req.body

    if (!name?.trim()) {
        throw new ApiError(400, "Item name is required")
    }

    if (price === undefined || price === null || Number.isNaN(Number(price))) {
        throw new ApiError(400, "Valid price is required")
    }

    let parsedQuantity = 0
    if (quantity !== undefined && quantity !== null && quantity !== "") {
        const numericQuantity = Number(quantity)
        if (Number.isNaN(numericQuantity) || numericQuantity < 0) {
            throw new ApiError(400, "Quantity must be 0 or more")
        }
        parsedQuantity = numericQuantity
    }

    let uploadedImageUrl = imageUrl
    let parsedRating = rating

    if (rating !== undefined) {
        const numericRating = Number(rating)
        if (Number.isNaN(numericRating) || numericRating < 0 || numericRating > 5) {
            throw new ApiError(400, "Rating must be between 0 and 5")
        }
        parsedRating = numericRating
    }

    if (req.file?.path) {
        try {
            const uploaded = await uploadOnCloudinary(req.file.path)
            if (!uploaded) {
                throw new ApiError(500, "Image upload failed")
            }
            uploadedImageUrl = uploaded?.secure_url || uploaded?.url
        } catch (error) {
            throw new ApiError(500, `Image upload failed: ${error.message || "Unknown error"}`)
        }
    }

    const foodCard = await FoodCard.create({
        name: name.trim(),
        price: Number(price),
        quantity: parsedQuantity,
        category,
        description,
        imageUrl: uploadedImageUrl,
        rating: parsedRating,
        isAvailable: isAvailable !== undefined ? isAvailable : parsedQuantity > 0,
        admin: req.admin?._id
    })

    if (Number(foodCard.quantity || 0) > 0) {
        await StockLog.create({
            foodCard: foodCard._id,
            delta: Number(foodCard.quantity || 0),
            quantityBefore: 0,
            quantityAfter: Number(foodCard.quantity || 0),
            changeType: 'admin_create',
            reason: 'Initial stock',
            admin: req.admin?._id
        })
    }

    return res.status(201).json(
        new ApiResponse(
            200,
            foodCard,
            "Menu item created"
        )
    )
})

const getFoodCards = asyncHandler(async (req, res) => {
    // Pagination
    const page = Math.max(
        Number(req.query.page) || 1,
        1
    );

    const limit = Math.min(
        Number(req.query.limit) || 12,
        50
    );

    const skip = (page - 1) * limit;

    // ----------------------------------------
    // FILTER
    // ----------------------------------------

    const filter = {
        isAvailable: true,
    };

    // Category filter
    // Example:
    // ?category=Women
    // ?category=Men
    // ?category=Kids

    if (req.query.category) {
        filter.category = req.query.category;
    }

    // ----------------------------------------
    // GET PRODUCTS + TOTAL COUNT
    // ----------------------------------------

    const [items, total] = await Promise.all([
        FoodCard.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),

        FoodCard.countDocuments(filter),
    ]);

    // ----------------------------------------
    // HAS MORE
    // ----------------------------------------

    const hasMore =
        skip + items.length < total;

    // ----------------------------------------
    // RESPONSE
    // ----------------------------------------

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                items,
                pagination: {
                    page,
                    limit,
                    total,
                    hasMore,
                },
            },
            "Products fetched successfully"
        )
    );
});

const getMyFoodCards = asyncHandler(async (req, res) => {
    const page = Math.max(
        Number(req.query.page) || 1,
        1
    );

    const limit = Math.min(
        Number(req.query.limit) || 12,
        50
    );

    const skip = (page - 1) * limit;

    const filter = {
        admin: req.admin?._id,
    };

    const [items, total] = await Promise.all([
        FoodCard.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),

        FoodCard.countDocuments(filter),
    ]);

    const hasMore =
        skip + items.length < total;

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                items,
                pagination: {
                    page,
                    limit,
                    total,
                    hasMore,
                },
            },
            "Admin menu items fetched"
        )
    );
});

const updateFoodCard = asyncHandler(async (req, res) => {
    const { id } = req.params
    const { name, price, quantity, category, description, imageUrl, isAvailable, rating } = req.body

    const existing = await FoodCard.findById(id)
    if (!existing) {
        throw new ApiError(404, "Menu item not found")
    }

    if (existing.admin?.toString() !== req.admin?._id?.toString()) {
        throw new ApiError(403, "You are not allowed to update this item")
    }

    const updates = {}
    if (name !== undefined) updates.name = name.trim()
    if (price !== undefined) updates.price = Number(price)
    if (quantity !== undefined) {
        const numericQuantity = Number(quantity)
        if (Number.isNaN(numericQuantity) || numericQuantity < 0) {
            throw new ApiError(400, "Quantity must be 0 or more")
        }
        updates.quantity = numericQuantity
        if (isAvailable === undefined) {
            updates.isAvailable = numericQuantity > 0
        }
    }
    if (category !== undefined) updates.category = category
    if (description !== undefined) updates.description = description
    if (imageUrl !== undefined) updates.imageUrl = imageUrl
    if (isAvailable !== undefined) updates.isAvailable = isAvailable
    if (rating !== undefined) {
        const numericRating = Number(rating)
        if (Number.isNaN(numericRating) || numericRating < 0 || numericRating > 5) {
            throw new ApiError(400, "Rating must be between 0 and 5")
        }
        updates.rating = numericRating
    }

    if (req.file?.path) {
        try {
            const uploaded = await uploadOnCloudinary(req.file.path)
            if (!uploaded) {
                throw new ApiError(500, "Image upload failed")
            }
            updates.imageUrl = uploaded?.secure_url || uploaded?.url
        } catch (error) {
            throw new ApiError(500, `Image upload failed: ${error.message || "Unknown error"}`)
        }
    }

    const updated = await FoodCard.findByIdAndUpdate(id, updates, { new: true })

    if (updates.quantity !== undefined && updated) {
        const before = Number(existing.quantity ?? 0)
        const after = Number(updated.quantity ?? 0)
        const delta = after - before
        if (delta !== 0) {
            await StockLog.create({
                foodCard: updated._id,
                delta,
                quantityBefore: before,
                quantityAfter: after,
                changeType: 'manual_update',
                reason: 'Admin stock update',
                admin: req.admin?._id
            })
        }
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updated,
            "Menu item updated"
        )
    )
})

const deleteFoodCard = asyncHandler(async (req, res) => {
    const { id } = req.params

    const existing = await FoodCard.findById(id)
    if (!existing) {
        throw new ApiError(404, "Menu item not found")
    }

    if (existing.admin?.toString() !== req.admin?._id?.toString()) {
        throw new ApiError(403, "You are not allowed to delete this item")
    }

    await FoodCard.findByIdAndDelete(id)

    return res.status(200).json(
        new ApiResponse(
            200,
            {},
            "Menu item deleted"
        )
    )
})

const updateFoodCardRating = asyncHandler(async (req, res) => {
    const { id } = req.params
    const { rating } = req.body

    const numericRating = Number(rating)
    if (Number.isNaN(numericRating) || numericRating < 0 || numericRating > 5) {
        throw new ApiError(400, "Rating must be between 0 and 5")
    }

    const updated = await FoodCard.findByIdAndUpdate(
        id,
        { rating: numericRating },
        { new: true }
    )

    if (!updated) {
        throw new ApiError(404, "Menu item not found")
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            updated,
            "Rating updated"
        )
    )
})

const addFoodCardReview = asyncHandler(async (req, res) => {
    const { id } = req.params
    const { rating, comment = '' } = req.body

    const numericRating = Number(rating)
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
        throw new ApiError(400, "Rating must be between 1 and 5")
    }

    const foodCard = await FoodCard.findById(id)
    if (!foodCard) {
        throw new ApiError(404, "Menu item not found")
    }

    const userId = req.user?._id
    const existingIndex = foodCard.reviews.findIndex(
        (review) => review.user?.toString() === userId?.toString()
    )

    if (existingIndex >= 0) {
        foodCard.reviews[existingIndex].rating = numericRating
        foodCard.reviews[existingIndex].comment = comment?.trim() || ''
    } else {
        foodCard.reviews.push({
            user: userId,
            name: req.user?.fullname || req.user?.fullName || req.user?.name || req.user?.email || 'User',
            rating: numericRating,
            comment: comment?.trim() || '',
            createdAt: new Date(),
        })
    }

    const totalReviews = foodCard.reviews.length
    const avgRating =
        totalReviews === 0
            ? 0
            : foodCard.reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / totalReviews

    foodCard.reviewCount = totalReviews
    foodCard.rating = Number(avgRating.toFixed(2))

    await foodCard.save()

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                rating: foodCard.rating,
                reviewCount: foodCard.reviewCount,
                reviews: foodCard.reviews,
            },
            "Review saved"
        )
    )
})

const getFoodCardReviews = asyncHandler(async (req, res) => {
    const { id } = req.params
    const foodCard = await FoodCard.findById(id).select("reviews rating reviewCount name")
    if (!foodCard) {
        throw new ApiError(404, "Menu item not found")
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                rating: foodCard.rating,
                reviewCount: foodCard.reviewCount,
                reviews: foodCard.reviews,
                name: foodCard.name,
            },
            "Reviews fetched"
        )
    )
})

export {
    createFoodCard,
    getFoodCards,
    getMyFoodCards,
    updateFoodCard,
    deleteFoodCard,
    updateFoodCardRating,
    addFoodCardReview,
    getFoodCardReviews
}
