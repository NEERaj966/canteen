import { Router } from "express";

import {
    getAddresses,
    getDefaultAddress,
    getAddressById,
    createAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress,
} from "../Controllers/Address.controller.js";

import { verifyJWTForUser } from "../Middleware/auth.middleware.js";

const router = Router();

/*
 * All address routes require
 * logged-in user.
 */
router.use(verifyJWTForUser);


// Get all addresses
router.get(
    "/",
    getAddresses
);


// Get default address
router.get(
    "/default",
    getDefaultAddress
);


// Get single address
router.get(
    "/:id",
    getAddressById
);


// Create address
router.post(
    "/Address",
    createAddress
);


// Update address
router.put(
    "/:id",
    updateAddress
);


// Set default address
router.patch(
    "/:id/default",
    setDefaultAddress
);


// Delete address
router.delete(
    "/:id",
    deleteAddress
);

export default router;