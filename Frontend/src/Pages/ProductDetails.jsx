import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";

const ProductDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // =========================================================
    // PRODUCT
    // =========================================================

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // =========================================================
    // QUANTITY
    // =========================================================

    const [quantity, setQuantity] = useState(1);

    // =========================================================
    // WISHLIST
    // =========================================================

    const [isFavorite, setIsFavorite] = useState(false);

    // =========================================================
    // CART / BUY NOW
    // =========================================================

    const [addingToCart, setAddingToCart] = useState(false);
    const [buyingNow, setBuyingNow] = useState(false);

    // =========================================================
    // ADDRESS
    // =========================================================

    const [address, setAddress] = useState(null);
    const [addressLoading, setAddressLoading] =
        useState(false);

    // =========================================================
    // REVIEWS
    // =========================================================

    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] =
        useState("");

    const [submittingReview, setSubmittingReview] =
        useState(false);

    // =========================================================
    // FETCH PRODUCT
    // =========================================================

    const fetchProduct = async () => {
        try {
            setLoading(true);
            setError("");

            const res = await axios.get(
                `${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${id}`,
                {
                    withCredentials: true,
                }
            );

            console.log(
                "Product detail response:",
                res.data
            );

            const productData =
                res.data?.data?.item ||
                res.data?.data ||
                null;

            if (!productData) {
                throw new Error(
                    "Product not found"
                );
            }

            setProduct(productData);

        } catch (error) {
            console.error(
                "Failed to fetch product:",
                error
            );

            setError(
                error.response?.data?.message ||
                error.message ||
                "Failed to load product."
            );
        } finally {
            setLoading(false);
        }
    };

    // =========================================================
    // FETCH ADDRESS
    // =========================================================

    const fetchAddress = async () => {
        try {
            setAddressLoading(true);

            /*
             * Connect this endpoint to your
             * existing user address API.
             */

            const res = await axios.get(
                `${import.meta.env.VITE_BASE_URL}/api/v1/addresses/default`,
                {
                    withCredentials: true,
                }
            );

            setAddress(
                res.data?.data?.address ||
                res.data?.data ||
                null
            );

        } catch (error) {
            console.error(
                "Failed to fetch address:",
                error
            );

            // Don't break product page
            setAddress(null);

        } finally {
            setAddressLoading(false);
        }
    };

    // =========================================================
    // INITIAL LOAD
    // =========================================================

    useEffect(() => {
        if (!id) return;

        fetchProduct();
        fetchAddress();
    }, [id]);

    // =========================================================
    // STOCK
    // =========================================================

    const stockStatus = useMemo(() => {
        if (!product) {
            return {
                text: "Checking stock...",
                className:
                    "bg-slate-100 text-slate-500 border-slate-200",
            };
        }

        const quantity =
            Number(product.quantity || 0);

        if (
            product.isAvailable === false ||
            quantity === 0
        ) {
            return {
                text: "Out of stock",
                className:
                    "bg-red-50 text-red-600 border-red-100",
            };
        }

        if (quantity <= 10) {
            return {
                text: `Only ${quantity} left`,
                className:
                    "bg-amber-50 text-amber-600 border-amber-100",
            };
        }

        return {
            text: "In stock",
            className:
                "bg-emerald-50 text-emerald-600 border-emerald-100",
        };
    }, [product]);

    const isOutOfStock =
        !product ||
        product.isAvailable === false ||
        Number(product.quantity || 0) === 0;

    // =========================================================
    // QUANTITY
    // =========================================================

    const increaseQuantity = () => {
        if (!product) return;

        const maxQuantity =
            Number(product.quantity || 0);

        setQuantity((current) =>
            Math.min(current + 1, maxQuantity)
        );
    };

    const decreaseQuantity = () => {
        setQuantity((current) =>
            Math.max(current - 1, 1)
        );
    };

    // =========================================================
    // FAVORITE
    // =========================================================

    const handleFavorite = async () => {
        try {
            /*
             * Connect this to:
             *
             * POST   /api/v1/wishlist/:productId
             * DELETE /api/v1/wishlist/:productId
             */

            setIsFavorite((current) => !current);

        } catch (error) {
            console.error(
                "Wishlist error:",
                error
            );
        }
    };

    // =========================================================
    // ADD TO CART
    // =========================================================

    const handleAddToCart = async () => {
        if (!product || isOutOfStock) return;

        try {
            setAddingToCart(true);

            /*
             * Connect your cart API here.
             *
             * Example:
             *
             * await axios.post(
             *   `${BASE_URL}/api/v1/cart`,
             *   {
             *      productId: product._id,
             *      quantity
             *   },
             *   {
             *      withCredentials: true
             *   }
             * );
             */

            console.log(
                "Add to cart:",
                {
                    productId: product._id,
                    quantity,
                }
            );

            alert(
                `${product.name} added to cart`
            );

        } catch (error) {
            console.error(
                "Add to cart failed:",
                error
            );
        } finally {
            setAddingToCart(false);
        }
    };

    // =========================================================
    // BUY NOW
    // =========================================================

    const handleBuyNow = async () => {
        if (!product || isOutOfStock) return;

        try {
            setBuyingNow(true);

            /*
             * Don't directly create the order here.
             *
             * Send the user to checkout with the
             * selected product and quantity.
             */

            navigate("/checkout", {
                state: {
                    product,
                    quantity,
                    buyNow: true,
                },
            });

        } catch (error) {
            console.error(
                "Buy now failed:",
                error
            );
        } finally {
            setBuyingNow(false);
        }
    };

    // =========================================================
    // SUBMIT REVIEW
    // =========================================================

    const handleSubmitReview = async (e) => {
        e.preventDefault();

        if (!product) return;

        if (!reviewComment.trim()) {
            return;
        }

        try {
            setSubmittingReview(true);

            const res = await axios.post(
                `${import.meta.env.VITE_BASE_URL}/api/v1/foodcards/${product._id}/reviews`,
                {
                    rating: reviewRating,
                    comment: reviewComment.trim(),
                },
                {
                    withCredentials: true,
                }
            );

            console.log(
                "Review response:",
                res.data
            );

            setReviewComment("");
            setReviewRating(5);

            await fetchProduct();

        } catch (error) {
            console.error(
                "Failed to submit review:",
                error
            );

            alert(
                error.response?.data?.message ||
                "Failed to submit review"
            );
        } finally {
            setSubmittingReview(false);
        }
    };

    // =========================================================
    // LOADING
    // =========================================================

    if (loading) {
        return (
            <div
                className="
                    min-h-screen
                    bg-slate-50
                    p-4
                    sm:p-6
                    lg:p-8
                "
            >
                <div
                    className="
                        mx-auto
                        max-w-7xl
                        animate-pulse
                    "
                >
                    <div
                        className="
                            mb-6
                            h-5
                            w-40
                            rounded
                            bg-slate-200
                        "
                    />

                    <div
                        className="
                            grid
                            gap-8
                            lg:grid-cols-2
                        "
                    >
                        <div
                            className="
                                h-[500px]
                                rounded-3xl
                                bg-slate-200
                            "
                        />

                        <div className="space-y-5">
                            <div
                                className="
                                    h-6
                                    w-24
                                    rounded
                                    bg-slate-200
                                "
                            />

                            <div
                                className="
                                    h-10
                                    w-3/4
                                    rounded
                                    bg-slate-200
                                "
                            />

                            <div
                                className="
                                    h-20
                                    w-full
                                    rounded
                                    bg-slate-200
                                "
                            />

                            <div
                                className="
                                    h-10
                                    w-32
                                    rounded
                                    bg-slate-200
                                "
                            />

                            <div
                                className="
                                    h-14
                                    w-full
                                    rounded-2xl
                                    bg-slate-200
                                "
                            />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // =========================================================
    // ERROR
    // =========================================================

    if (error || !product) {
        return (
            <div
                className="
                    flex
                    min-h-screen
                    items-center
                    justify-center
                    bg-slate-50
                    px-4
                "
            >
                <div
                    className="
                        w-full
                        max-w-md
                        rounded-3xl
                        border
                        border-slate-200
                        bg-white
                        p-8
                        text-center
                        shadow-sm
                    "
                >
                    <div
                        className="
                            mx-auto
                            flex
                            h-16
                            w-16
                            items-center
                            justify-center
                            rounded-2xl
                            bg-red-50
                            text-2xl
                        "
                    >
                        ⚠️
                    </div>

                    <h2
                        className="
                            mt-5
                            text-lg
                            font-bold
                            text-slate-900
                        "
                    >
                        Product not found
                    </h2>

                    <p
                        className="
                            mt-2
                            text-sm
                            leading-6
                            text-slate-400
                        "
                    >
                        {error ||
                            "The product you're looking for is no longer available."}
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate(-1)
                        }
                        className="
                            mt-6
                            rounded-xl
                            bg-slate-900
                            px-5
                            py-3
                            text-sm
                            font-semibold
                            text-white
                            transition
                            hover:bg-slate-800
                        "
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    // =========================================================
    // PAGE
    // =========================================================

    return (
        <div
            className="
                min-h-screen
                bg-slate-50
                px-4
                py-6
                sm:px-6
                lg:px-8
            "
        >
            <div className="mx-auto max-w-7xl">

                {/* =================================================
                    BREADCRUMB
                ================================================= */}

                <div
                    className="
                        mb-6
                        flex
                        items-center
                        gap-2
                        text-xs
                        text-slate-400
                    "
                >
                    <button
                        type="button"
                        onClick={() =>
                            navigate(-1)
                        }
                        className="
                            font-medium
                            transition
                            hover:text-slate-700
                        "
                    >
                        Products
                    </button>

                    <span>›</span>

                    <span className="text-slate-600">
                        {product.name}
                    </span>
                </div>

                {/* =================================================
                    PRODUCT SECTION
                ================================================= */}

                <div
                    className="
                        grid
                        gap-8
                        lg:grid-cols-[1.05fr_0.95fr]
                    "
                >

                    {/* =================================================
                        PRODUCT IMAGE
                    ================================================= */}

                    <div
                        className="
                            relative
                            overflow-hidden
                            rounded-[2rem]
                            border
                            border-slate-200
                            bg-white
                            shadow-sm
                        "
                    >
                        <div
                            className="
                                relative
                                flex
                                min-h-[420px]
                                items-center
                                justify-center
                                bg-slate-100
                                sm:min-h-[550px]
                            "
                        >
                            {product.imageUrl ? (
                                <img
                                    src={
                                        product.imageUrl
                                    }
                                    alt={
                                        product.name
                                    }
                                    className="
                                        h-full
                                        max-h-[550px]
                                        w-full
                                        object-cover
                                    "
                                />
                            ) : (
                                <div
                                    className="
                                        flex
                                        flex-col
                                        items-center
                                        justify-center
                                        text-slate-300
                                    "
                                >
                                    <span className="text-7xl">
                                        📦
                                    </span>

                                    <span
                                        className="
                                            mt-3
                                            text-xs
                                            font-medium
                                        "
                                    >
                                        No product image
                                    </span>
                                </div>
                            )}

                            {/* CATEGORY */}

                            <span
                                className="
                                    absolute
                                    left-5
                                    top-5
                                    rounded-full
                                    bg-white/95
                                    px-4
                                    py-2
                                    text-[10px]
                                    font-bold
                                    uppercase
                                    tracking-wider
                                    text-slate-700
                                    shadow-sm
                                    backdrop-blur
                                "
                            >
                                {product.category}
                            </span>

                            {/* FAVORITE */}

                            <button
                                type="button"
                                onClick={
                                    handleFavorite
                                }
                                className="
                                    absolute
                                    right-5
                                    top-5
                                    flex
                                    h-11
                                    w-11
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-white/95
                                    text-lg
                                    shadow-lg
                                    backdrop-blur
                                    transition
                                    hover:scale-105
                                "
                                aria-label="Add to wishlist"
                            >
                                {isFavorite
                                    ? "❤️"
                                    : "🤍"}
                            </button>
                        </div>
                    </div>

                    {/* =================================================
                        PRODUCT INFORMATION
                    ================================================= */}

                    <div
                        className="
                            flex
                            flex-col
                            rounded-[2rem]
                            border
                            border-slate-200
                            bg-white
                            p-6
                            shadow-sm
                            sm:p-8
                        "
                    >

                        {/* CATEGORY */}

                        <div
                            className="
                                flex
                                items-center
                                justify-between
                            "
                        >
                            <span
                                className="
                                    rounded-full
                                    bg-amber-50
                                    px-3
                                    py-1.5
                                    text-[10px]
                                    font-bold
                                    uppercase
                                    tracking-wider
                                    text-amber-600
                                "
                            >
                                {product.category}
                            </span>

                            <span
                                className={`
                                    rounded-full
                                    border
                                    px-3
                                    py-1.5
                                    text-[10px]
                                    font-semibold
                                    ${stockStatus.className}
                                `}
                            >
                                {stockStatus.text}
                            </span>
                        </div>

                        {/* NAME */}

                        <h1
                            className="
                                mt-5
                                text-3xl
                                font-bold
                                leading-tight
                                tracking-tight
                                text-slate-900
                                sm:text-4xl
                            "
                        >
                            {product.name}
                        </h1>

                        {/* RATING */}

                        <div
                            className="
                                mt-4
                                flex
                                flex-wrap
                                items-center
                                gap-3
                            "
                        >
                            <div
                                className="
                                    flex
                                    items-center
                                    gap-1
                                    rounded-full
                                    bg-amber-50
                                    px-3
                                    py-1.5
                                "
                            >
                                <span className="text-amber-400">
                                    ★
                                </span>

                                <span
                                    className="
                                        text-xs
                                        font-bold
                                        text-slate-700
                                    "
                                >
                                    {Number(
                                        product.rating ||
                                            0
                                    ).toFixed(1)}
                                </span>
                            </div>

                            <span
                                className="
                                    text-xs
                                    text-slate-400
                                "
                            >
                                {product.reviewCount ||
                                    0}{" "}
                                customer reviews
                            </span>
                        </div>

                        {/* DESCRIPTION */}

                        <div className="mt-7">
                            <p
                                className="
                                    text-xs
                                    font-bold
                                    uppercase
                                    tracking-wider
                                    text-slate-400
                                "
                            >
                                Description
                            </p>

                            <p
                                className="
                                    mt-3
                                    text-sm
                                    leading-7
                                    text-slate-500
                                "
                            >
                                {product.description ||
                                    "This product does not have a description yet."}
                            </p>
                        </div>

                        {/* PRICE */}

                        <div
                            className="
                                mt-7
                                border-y
                                border-slate-100
                                py-6
                            "
                        >
                            <p
                                className="
                                    text-xs
                                    font-medium
                                    text-slate-400
                                "
                            >
                                Price
                            </p>

                            <div
                                className="
                                    mt-1
                                    flex
                                    items-end
                                    gap-2
                                "
                            >
                                <span
                                    className="
                                        text-3xl
                                        font-bold
                                        text-slate-900
                                    "
                                >
                                    ₹
                                    {Number(
                                        product.price ||
                                            0
                                    ).toLocaleString(
                                        "en-IN"
                                    )}
                                </span>

                                <span
                                    className="
                                        pb-1
                                        text-xs
                                        text-slate-400
                                    "
                                >
                                    Inclusive of all taxes
                                </span>
                            </div>
                        </div>

                        {/* QUANTITY */}

                        {!isOutOfStock && (
                            <div className="mt-6">
                                <p
                                    className="
                                        text-xs
                                        font-bold
                                        text-slate-700
                                    "
                                >
                                    Quantity
                                </p>

                                <div
                                    className="
                                        mt-3
                                        flex
                                        w-fit
                                        items-center
                                        overflow-hidden
                                        rounded-xl
                                        border
                                        border-slate-200
                                    "
                                >
                                    <button
                                        type="button"
                                        onClick={
                                            decreaseQuantity
                                        }
                                        disabled={
                                            quantity <=
                                            1
                                        }
                                        className="
                                            flex
                                            h-11
                                            w-11
                                            items-center
                                            justify-center
                                            text-lg
                                            text-slate-500
                                            transition
                                            hover:bg-slate-50
                                            disabled:opacity-30
                                        "
                                    >
                                        −
                                    </button>

                                    <span
                                        className="
                                            flex
                                            h-11
                                            w-12
                                            items-center
                                            justify-center
                                            border-x
                                            border-slate-200
                                            text-sm
                                            font-bold
                                            text-slate-800
                                        "
                                    >
                                        {quantity}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={
                                            increaseQuantity
                                        }
                                        disabled={
                                            quantity >=
                                            Number(
                                                product.quantity ||
                                                    0
                                            )
                                        }
                                        className="
                                            flex
                                            h-11
                                            w-11
                                            items-center
                                            justify-center
                                            text-lg
                                            text-slate-500
                                            transition
                                            hover:bg-slate-50
                                            disabled:opacity-30
                                        "
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ACTIONS */}

                        <div className="mt-7">
                            <div
                                className="
                                    grid
                                    gap-3
                                    sm:grid-cols-[1fr_1.2fr]
                                "
                            >
                                <button
                                    type="button"
                                    onClick={
                                        handleAddToCart
                                    }
                                    disabled={
                                        isOutOfStock ||
                                        addingToCart
                                    }
                                    className="
                                        flex
                                        h-13
                                        items-center
                                        justify-center
                                        gap-2
                                        rounded-2xl
                                        border
                                        border-amber-200
                                        bg-amber-50
                                        px-5
                                        text-sm
                                        font-bold
                                        text-amber-700
                                        transition
                                        hover:bg-amber-100
                                        disabled:cursor-not-allowed
                                        disabled:opacity-50
                                    "
                                >
                                    {addingToCart ? (
                                        <>
                                            <span
                                                className="
                                                    h-4
                                                    w-4
                                                    animate-spin
                                                    rounded-full
                                                    border-2
                                                    border-amber-300
                                                    border-t-amber-700
                                                "
                                            />

                                            Adding...
                                        </>
                                    ) : (
                                        <>
                                            🛒
                                            Add to Cart
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={
                                        handleBuyNow
                                    }
                                    disabled={
                                        isOutOfStock ||
                                        buyingNow
                                    }
                                    className="
                                        flex
                                        h-13
                                        items-center
                                        justify-center
                                        gap-2
                                        rounded-2xl
                                        bg-slate-900
                                        px-5
                                        text-sm
                                        font-bold
                                        text-white
                                        shadow-lg
                                        shadow-slate-200
                                        transition
                                        hover:bg-slate-800
                                        disabled:cursor-not-allowed
                                        disabled:opacity-50
                                    "
                                >
                                    {buyingNow ? (
                                        <>
                                            <span
                                                className="
                                                    h-4
                                                    w-4
                                                    animate-spin
                                                    rounded-full
                                                    border-2
                                                    border-slate-500
                                                    border-t-white
                                                "
                                            />

                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            ⚡
                                            Buy Now
                                        </>
                                    )}
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={
                                    handleFavorite
                                }
                                className="
                                    mt-3
                                    flex
                                    h-12
                                    w-full
                                    items-center
                                    justify-center
                                    gap-2
                                    rounded-2xl
                                    border
                                    border-slate-200
                                    bg-white
                                    text-xs
                                    font-semibold
                                    text-slate-600
                                    transition
                                    hover:bg-slate-50
                                "
                            >
                                {isFavorite
                                    ? "❤️ Remove from Wishlist"
                                    : "♡ Add to Wishlist"}
                            </button>
                        </div>

                        {/* BENEFITS */}

                        <div
                            className="
                                mt-7
                                grid
                                grid-cols-1
                                gap-3
                                sm:grid-cols-3
                            "
                        >
                            <div
                                className="
                                    rounded-2xl
                                    bg-slate-50
                                    p-4
                                "
                            >
                                <span className="text-lg">
                                    🚚
                                </span>

                                <p
                                    className="
                                        mt-2
                                        text-[10px]
                                        font-bold
                                        text-slate-700
                                    "
                                >
                                    Fast Delivery
                                </p>
                            </div>

                            <div
                                className="
                                    rounded-2xl
                                    bg-slate-50
                                    p-4
                                "
                            >
                                <span className="text-lg">
                                    🔒
                                </span>

                                <p
                                    className="
                                        mt-2
                                        text-[10px]
                                        font-bold
                                        text-slate-700
                                    "
                                >
                                    Secure Payment
                                </p>
                            </div>

                            <div
                                className="
                                    rounded-2xl
                                    bg-slate-50
                                    p-4
                                "
                            >
                                <span className="text-lg">
                                    ↩️
                                </span>

                                <p
                                    className="
                                        mt-2
                                        text-[10px]
                                        font-bold
                                        text-slate-700
                                    "
                                >
                                    Easy Returns
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* =================================================
                    DELIVERY ADDRESS
                ================================================= */}

                <section
                    className="
                        mt-8
                        rounded-[2rem]
                        border
                        border-slate-200
                        bg-white
                        p-6
                        shadow-sm
                        sm:p-8
                    "
                >
                    <div
                        className="
                            flex
                            flex-col
                            gap-4
                            sm:flex-row
                            sm:items-center
                            sm:justify-between
                        "
                    >
                        <div>
                            <div
                                className="
                                    flex
                                    items-center
                                    gap-2
                                "
                            >
                                <span className="text-lg">
                                    📍
                                </span>

                                <h2
                                    className="
                                        text-base
                                        font-bold
                                        text-slate-900
                                    "
                                >
                                    Delivery Address
                                </h2>
                            </div>

                            <p
                                className="
                                    mt-1
                                    text-xs
                                    text-slate-400
                                "
                            >
                                Choose where you want
                                your order delivered
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/addresses"
                                )
                            }
                            className="
                                rounded-xl
                                border
                                border-slate-200
                                px-4
                                py-2.5
                                text-xs
                                font-bold
                                text-slate-700
                                transition
                                hover:bg-slate-50
                            "
                        >
                            {address
                                ? "Change Address"
                                : "Add Address"}
                        </button>
                    </div>

                    <div className="mt-5">

                        {addressLoading ? (
                            <div
                                className="
                                    animate-pulse
                                    rounded-2xl
                                    bg-slate-50
                                    p-5
                                "
                            >
                                <div
                                    className="
                                        h-4
                                        w-32
                                        rounded
                                        bg-slate-200
                                    "
                                />

                                <div
                                    className="
                                        mt-3
                                        h-3
                                        w-full
                                        rounded
                                        bg-slate-200
                                    "
                                />

                                <div
                                    className="
                                        mt-2
                                        h-3
                                        w-2/3
                                        rounded
                                        bg-slate-200
                                    "
                                />
                            </div>
                        ) : address ? (

                            <div
                                className="
                                    rounded-2xl
                                    border
                                    border-amber-100
                                    bg-amber-50/50
                                    p-5
                                "
                            >
                                <div
                                    className="
                                        flex
                                        items-start
                                        justify-between
                                        gap-4
                                    "
                                >
                                    <div>
                                        <div
                                            className="
                                                flex
                                                items-center
                                                gap-2
                                            "
                                        >
                                            <p
                                                className="
                                                    text-sm
                                                    font-bold
                                                    text-slate-900
                                                "
                                            >
                                                {address.name}
                                            </p>

                                            {address.type && (
                                                <span
                                                    className="
                                                        rounded-full
                                                        bg-white
                                                        px-2
                                                        py-1
                                                        text-[9px]
                                                        font-bold
                                                        uppercase
                                                        text-amber-600
                                                    "
                                                >
                                                    {
                                                        address.type
                                                    }
                                                </span>
                                            )}
                                        </div>

                                        <p
                                            className="
                                                mt-2
                                                max-w-2xl
                                                text-xs
                                                leading-6
                                                text-slate-500
                                            "
                                        >
                                            {address.address ||
                                                address.addressLine1}
                                            {address.addressLine2 &&
                                                `, ${address.addressLine2}`}
                                            {address.city &&
                                                `, ${address.city}`}
                                            {address.state &&
                                                `, ${address.state}`}
                                            {address.pincode &&
                                                ` - ${address.pincode}`}
                                        </p>

                                        {address.phone && (
                                            <p
                                                className="
                                                    mt-2
                                                    text-xs
                                                    font-medium
                                                    text-slate-600
                                                "
                                            >
                                                📞{" "}
                                                {
                                                    address.phone
                                                }
                                            </p>
                                        )}
                                    </div>

                                    <span
                                        className="
                                            shrink-0
                                            rounded-full
                                            bg-emerald-50
                                            px-3
                                            py-1.5
                                            text-[10px]
                                            font-bold
                                            text-emerald-600
                                        "
                                    >
                                        ✓ Selected
                                    </span>
                                </div>
                            </div>

                        ) : (

                            <div
                                className="
                                    rounded-2xl
                                    border
                                    border-dashed
                                    border-slate-300
                                    bg-slate-50
                                    p-7
                                    text-center
                                "
                            >
                                <div
                                    className="
                                        mx-auto
                                        flex
                                        h-12
                                        w-12
                                        items-center
                                        justify-center
                                        rounded-xl
                                        bg-white
                                        text-xl
                                        shadow-sm
                                    "
                                >
                                    📍
                                </div>

                                <h3
                                    className="
                                        mt-3
                                        text-sm
                                        font-bold
                                        text-slate-800
                                    "
                                >
                                    Add a delivery address
                                </h3>

                                <p
                                    className="
                                        mx-auto
                                        mt-1
                                        max-w-sm
                                        text-xs
                                        leading-5
                                        text-slate-400
                                    "
                                >
                                    Add your address to
                                    check delivery options
                                    for this product.
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            "/addresses"
                                        )
                                    }
                                    className="
                                        mt-4
                                        rounded-xl
                                        bg-slate-900
                                        px-4
                                        py-2.5
                                        text-xs
                                        font-bold
                                        text-white
                                        transition
                                        hover:bg-slate-800
                                    "
                                >
                                    Add Address
                                </button>
                            </div>
                        )}
                    </div>
                </section>

                {/* =================================================
                    REVIEWS
                ================================================= */}

                <section
                    className="
                        mt-8
                        rounded-[2rem]
                        border
                        border-slate-200
                        bg-white
                        p-6
                        shadow-sm
                        sm:p-8
                    "
                >
                    <div
                        className="
                            grid
                            gap-8
                            lg:grid-cols-[280px_1fr]
                        "
                    >

                        {/* RATING SUMMARY */}

                        <div>
                            <p
                                className="
                                    text-xs
                                    font-bold
                                    uppercase
                                    tracking-wider
                                    text-slate-400
                                "
                            >
                                Customer Reviews
                            </p>

                            <div
                                className="
                                    mt-5
                                    rounded-3xl
                                    bg-slate-50
                                    p-6
                                "
                            >
                                <p
                                    className="
                                        text-4xl
                                        font-bold
                                        text-slate-900
                                    "
                                >
                                    {Number(
                                        product.rating ||
                                            0
                                    ).toFixed(1)}
                                </p>

                                <div
                                    className="
                                        mt-2
                                        flex
                                        gap-1
                                    "
                                >
                                    {[1, 2, 3, 4, 5].map(
                                        (star) => (
                                            <span
                                                key={
                                                    star
                                                }
                                                className={
                                                    star <=
                                                    Math.round(
                                                        Number(
                                                            product.rating ||
                                                                0
                                                        )
                                                    )
                                                        ? "text-amber-400"
                                                        : "text-slate-200"
                                                }
                                            >
                                                ★
                                            </span>
                                        )
                                    )}
                                </div>

                                <p
                                    className="
                                        mt-2
                                        text-xs
                                        text-slate-400
                                    "
                                >
                                    Based on{" "}
                                    {product.reviewCount ||
                                        0}{" "}
                                    reviews
                                </p>
                            </div>
                        </div>

                        {/* REVIEWS */}

                        <div>
                            {product.reviews?.length >
                            0 ? (
                                <div className="space-y-5">
                                    {product.reviews.map(
                                        (
                                            review,
                                            index
                                        ) => (
                                            <div
                                                key={
                                                    review._id ||
                                                    index
                                                }
                                                className="
                                                    rounded-2xl
                                                    border
                                                    border-slate-100
                                                    p-5
                                                "
                                            >
                                                <div
                                                    className="
                                                        flex
                                                        items-start
                                                        justify-between
                                                        gap-4
                                                    "
                                                >
                                                    <div>
                                                        <p
                                                            className="
                                                                text-sm
                                                                font-bold
                                                                text-slate-800
                                                            "
                                                        >
                                                            {review.name ||
                                                                "Customer"}
                                                        </p>

                                                        <div
                                                            className="
                                                                mt-1
                                                                flex
                                                                gap-0.5
                                                            "
                                                        >
                                                            {[1, 2, 3, 4, 5].map(
                                                                (
                                                                    star
                                                                ) => (
                                                                    <span
                                                                        key={
                                                                            star
                                                                        }
                                                                        className={
                                                                            star <=
                                                                            review.rating
                                                                                ? "text-amber-400"
                                                                                : "text-slate-200"
                                                                        }
                                                                    >
                                                                        ★
                                                                    </span>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>

                                                    {review.createdAt && (
                                                        <span
                                                            className="
                                                                text-[10px]
                                                                text-slate-400
                                                            "
                                                        >
                                                            {new Date(
                                                                review.createdAt
                                                            ).toLocaleDateString(
                                                                "en-IN",
                                                                {
                                                                    day: "numeric",
                                                                    month: "short",
                                                                    year: "numeric",
                                                                }
                                                            )}
                                                        </span>
                                                    )}
                                                </div>

                                                {review.comment && (
                                                    <p
                                                        className="
                                                            mt-4
                                                            text-xs
                                                            leading-6
                                                            text-slate-500
                                                        "
                                                    >
                                                        {
                                                            review.comment
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        )
                                    )}
                                </div>
                            ) : (
                                <div
                                    className="
                                        rounded-2xl
                                        border
                                        border-dashed
                                        border-slate-200
                                        p-8
                                        text-center
                                    "
                                >
                                    <span className="text-3xl">
                                        ⭐
                                    </span>

                                    <p
                                        className="
                                            mt-3
                                            text-sm
                                            font-bold
                                            text-slate-700
                                        "
                                    >
                                        No reviews yet
                                    </p>

                                    <p
                                        className="
                                            mt-1
                                            text-xs
                                            text-slate-400
                                        "
                                    >
                                        Be the first person
                                        to review this
                                        product.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* =================================================
                        WRITE REVIEW
                    ================================================= */}

                    <div
                        className="
                            mt-8
                            border-t
                            border-slate-100
                            pt-8
                        "
                    >
                        <h3
                            className="
                                text-sm
                                font-bold
                                text-slate-900
                            "
                        >
                            Write a Review
                        </h3>

                        <form
                            onSubmit={
                                handleSubmitReview
                            }
                            className="mt-5"
                        >
                            {/* STAR SELECTOR */}

                            <div>
                                <p
                                    className="
                                        text-xs
                                        font-semibold
                                        text-slate-600
                                    "
                                >
                                    Your Rating
                                </p>

                                <div
                                    className="
                                        mt-2
                                        flex
                                        gap-1
                                    "
                                >
                                    {[1, 2, 3, 4, 5].map(
                                        (star) => (
                                            <button
                                                key={
                                                    star
                                                }
                                                type="button"
                                                onClick={() =>
                                                    setReviewRating(
                                                        star
                                                    )
                                                }
                                                className="
                                                    text-2xl
                                                    transition
                                                    hover:scale-110
                                                "
                                            >
                                                <span
                                                    className={
                                                        star <=
                                                        reviewRating
                                                            ? "text-amber-400"
                                                            : "text-slate-200"
                                                    }
                                                >
                                                    ★
                                                </span>
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>

                            {/* COMMENT */}

                            <textarea
                                value={
                                    reviewComment
                                }
                                onChange={(e) =>
                                    setReviewComment(
                                        e.target.value
                                    )
                                }
                                rows={4}
                                placeholder="Share your experience with this product..."
                                className="
                                    mt-5
                                    w-full
                                    resize-none
                                    rounded-2xl
                                    border
                                    border-slate-200
                                    bg-slate-50
                                    px-4
                                    py-3
                                    text-sm
                                    text-slate-700
                                    outline-none
                                    transition
                                    placeholder:text-slate-400
                                    focus:border-amber-400
                                    focus:bg-white
                                    focus:ring-4
                                    focus:ring-amber-100
                                "
                            />

                            <div
                                className="
                                    mt-4
                                    flex
                                    justify-end
                                "
                            >
                                <button
                                    type="submit"
                                    disabled={
                                        submittingReview ||
                                        !reviewComment.trim()
                                    }
                                    className="
                                        rounded-xl
                                        bg-slate-900
                                        px-5
                                        py-3
                                        text-xs
                                        font-bold
                                        text-white
                                        transition
                                        hover:bg-slate-800
                                        disabled:cursor-not-allowed
                                        disabled:opacity-50
                                    "
                                >
                                    {submittingReview
                                        ? "Submitting..."
                                        : "Submit Review"}
                                </button>
                            </div>
                        </form>
                    </div>
                </section>

                {/* =================================================
                    BACK TO PRODUCTS
                ================================================= */}

                <div
                    className="
                        mt-8
                        flex
                        justify-center
                        pb-8
                    "
                >
                    <button
                        type="button"
                        onClick={() =>
                            navigate(-1)
                        }
                        className="
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            px-5
                            py-3
                            text-xs
                            font-bold
                            text-slate-600
                            shadow-sm
                            transition
                            hover:bg-slate-50
                        "
                    >
                        ← Continue Shopping
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProductDetailPage;