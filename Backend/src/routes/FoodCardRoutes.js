import { Router } from "express";
import {
    createFoodCard,
    getFoodCards,
    getMyFoodCards,
    updateFoodCard,
    deleteFoodCard,
    updateFoodCardRating,
    addFoodCardReview,
    getFoodCardReviews
} from "../Controllers/FoodCard.controller.js";
import { verifyJWTForAdmin, verifyJWTForUser } from "../Middleware/auth.middleware.js";
import { upload } from "../Middleware/upload.middleware.js";

const router = Router();

router.route("/")
    .get(getFoodCards)
    .post(verifyJWTForAdmin, upload.single("image"), createFoodCard);

router.route("/my")
    .get(verifyJWTForAdmin, getMyFoodCards);

router.route("/:id")
    .put(verifyJWTForAdmin, upload.single("image"), updateFoodCard)
    .delete(verifyJWTForAdmin, deleteFoodCard);

router.route("/:id/rating")
    .patch(updateFoodCardRating);

router.route("/:id/reviews")
    .get(getFoodCardReviews)
    .post(verifyJWTForUser, addFoodCardReview);

export default router;
