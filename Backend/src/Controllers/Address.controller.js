import {asyncHandler} from "../utills/AsyncHanddler.js";

import { Address } from "../models/address.model.js";

import { ApiResponse } from "../utills/ApiResponse.js";

const getAddresses = asyncHandler(async (req, res) => {
    const userId = req.user?._id;

    if (!userId) {
        return res.status(401).json(
            new ApiResponse(
                401,
                null,
                "Unauthorized"
            )
        );
    }

    const addresses = await Address.find({
        user: userId,
    }).sort({
        isDefault: -1,
        createdAt: -1,
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                addresses,
            },
            "Addresses fetched successfully"
        )
    );
});


const createAddress = asyncHandler(
    async (req, res) => {
        const userId = req.user?._id;

        if (!userId) {
            return res.status(401).json(
                new ApiResponse(
                    401,
                    null,
                    "Unauthorized"
                )
            );
        }

        const {
            name,
            phone,
            addressLine1,
            addressLine2,
            city,
            state,
            pincode,
            landmark,
            type,
            isDefault,
        } = req.body;

        // Required fields
        if (
            !name ||
            !phone ||
            !addressLine1 ||
            !city ||
            !state ||
            !pincode
        ) {
            return res.status(400).json(
                new ApiResponse(
                    400,
                    null,
                    "Please provide all required address fields"
                )
            );
        }

        // Check whether user already has addresses
        const existingAddress =
            await Address.findOne({
                user: userId,
            });

        /*
         * First address automatically becomes
         * default.
         */
        const shouldBeDefault =
            !existingAddress || isDefault === true;

        /*
         * If this address is default,
         * remove default from old addresses.
         */
        if (shouldBeDefault) {
            await Address.updateMany(
                {
                    user: userId,
                    isDefault: true,
                },
                {
                    $set: {
                        isDefault: false,
                    },
                }
            );
        }

        const address = await Address.create({
            user: userId,

            name: name.trim(),

            phone: phone.trim(),

            addressLine1:
                addressLine1.trim(),

            addressLine2:
                addressLine2?.trim() || "",

            city: city.trim(),

            state: state.trim(),

            pincode: pincode.trim(),

            landmark:
                landmark?.trim() || "",

            type: type || "Home",

            isDefault: shouldBeDefault,
        });

        return res.status(201).json(
            new ApiResponse(
                201,
                {
                    address,
                },
                "Address added successfully"
            )
        );
    }
);

const updateAddress = asyncHandler(
    async (req, res) => {
        const userId = req.user?._id;

        const { id } = req.params;

        if (!userId) {
            return res.status(401).json(
                new ApiResponse(
                    401,
                    null,
                    "Unauthorized"
                )
            );
        }

        const {
            name,
            phone,
            addressLine1,
            addressLine2,
            city,
            state,
            pincode,
            landmark,
            type,
            isDefault,
        } = req.body;

        const address = await Address.findOne({
            _id: id,
            user: userId,
        });

        if (!address) {
            return res.status(404).json(
                new ApiResponse(
                    404,
                    null,
                    "Address not found"
                )
            );
        }

        /*
         * If changing this address to default,
         * remove default from other addresses.
         */
        if (isDefault === true) {
            await Address.updateMany(
                {
                    user: userId,
                    _id: {
                        $ne: id,
                    },
                    isDefault: true,
                },
                {
                    $set: {
                        isDefault: false,
                    },
                }
            );
        }

        address.name =
            name?.trim() ?? address.name;

        address.phone =
            phone?.trim() ?? address.phone;

        address.addressLine1 =
            addressLine1?.trim() ??
            address.addressLine1;

        address.addressLine2 =
            addressLine2?.trim() ??
            address.addressLine2;

        address.city =
            city?.trim() ?? address.city;

        address.state =
            state?.trim() ?? address.state;

        address.pincode =
            pincode?.trim() ??
            address.pincode;

        address.landmark =
            landmark?.trim() ??
            address.landmark;

        address.type =
            type ?? address.type;

        if (typeof isDefault === "boolean") {
            address.isDefault = isDefault;
        }

        await address.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    address,
                },
                "Address updated successfully"
            )
        );
    }
);

const deleteAddress = asyncHandler(
    async (req, res) => {
        const userId = req.user?._id;

        const { id } = req.params;

        if (!userId) {
            return res.status(401).json(
                new ApiResponse(
                    401,
                    null,
                    "Unauthorized"
                )
            );
        }

        const address = await Address.findOne({
            _id: id,
            user: userId,
        });

        if (!address) {
            return res.status(404).json(
                new ApiResponse(
                    404,
                    null,
                    "Address not found"
                )
            );
        }

        const wasDefault =
            address.isDefault;

        await Address.deleteOne({
            _id: id,
            user: userId,
        });

        /*
         * If deleted address was default,
         * automatically make another address default.
         */
        if (wasDefault) {
            const nextAddress =
                await Address.findOne({
                    user: userId,
                }).sort({
                    createdAt: -1,
                });

            if (nextAddress) {
                nextAddress.isDefault = true;

                await nextAddress.save();
            }
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                null,
                "Address deleted successfully"
            )
        );
    }
);


const getAddressById = asyncHandler(
    async (req, res) => {
        const userId = req.user?._id;

        const { id } = req.params;

        if (!userId) {
            return res.status(401).json(
                new ApiResponse(
                    401,
                    null,
                    "Unauthorized"
                )
            );
        }

        const address = await Address.findOne({
            _id: id,
            user: userId,
        });

        if (!address) {
            return res.status(404).json(
                new ApiResponse(
                    404,
                    null,
                    "Address not found"
                )
            );
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    address,
                },
                "Address fetched successfully"
            )
        );
    }
);

const setDefaultAddress = asyncHandler(
    async (req, res) => {
        const userId = req.user?._id;

        const { id } = req.params;

        if (!userId) {
            return res.status(401).json(
                new ApiResponse(
                    401,
                    null,
                    "Unauthorized"
                )
            );
        }

        const address = await Address.findOne({
            _id: id,
            user: userId,
        });

        if (!address) {
            return res.status(404).json(
                new ApiResponse(
                    404,
                    null,
                    "Address not found"
                )
            );
        }

        await Address.updateMany(
            {
                user: userId,
                isDefault: true,
            },
            {
                $set: {
                    isDefault: false,
                },
            }
        );

        address.isDefault = true;

        await address.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    address,
                },
                "Default address updated successfully"
            )
        );
    }
);


const getDefaultAddress = asyncHandler(
    async (req, res) => {
        const userId = req.user?._id;

        if (!userId) {
            return res.status(401).json(
                new ApiResponse(
                    401,
                    null,
                    "Unauthorized"
                )
            );
        }

        const address = await Address.findOne({
            user: userId,
            isDefault: true,
        });

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    address,
                },
                address
                    ? "Default address fetched successfully"
                    : "No default address found"
            )
        );
    }
);


export {
    getAddresses,
    getDefaultAddress,
    getAddressById,
    createAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress,
};