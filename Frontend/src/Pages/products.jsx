import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const PRODUCTS_PER_PAGE = 12;

const Products = ({
    adminPortal = true,
    onAddProduct,
    onView,
    onEdit,
    onDelete,
}) => {
    // =========================================================
    // STATE
    // =========================================================

    const [products, setProducts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    const [error, setError] = useState("");

    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);

    // Filters
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All");
    const [stockFilter, setStockFilter] = useState("All");
    const [ratingFilter, setRatingFilter] = useState(0);

    const [priceRange, setPriceRange] = useState(5000);

    // Sorting
    const [sortBy, setSortBy] = useState("newest");

    // =========================================================
    // CATEGORIES
    // =========================================================

    const categories = [
        "All",
        "Women",
        "Men",
        "Kids",
        "Other",
    ];

    // =========================================================
    // FETCH PRODUCTS
    // =========================================================

    const fetchProducts = async (pageNumber = 1) => {
        setError('')
        try {

            if (pageNumber === 1) {
                setLoading(true);
            } else {
                setLoadingMore(true);
            }

            const token = localStorage.getItem('adminToken')
            const endpoint = adminPortal ? '/api/v1/foodcards/my' : '/api/v1/foodcards'
            const res = await axios.get(`${import.meta.env.VITE_BASE_URL}${endpoint}`, {
                 params: {
                        page: pageNumber,
                        limit: PRODUCTS_PER_PAGE,
                    },
                headers: adminPortal
                    ? {
                        Authorization: `Bearer ${token}`,
                    }
                    : {},
            })



            const newProducts =
                res.data?.data || [];

            const pagination =
                res.data?.data?.pagination;

            if (pageNumber === 1) {
                setProducts(newProducts);
            } else {
                setProducts((previous) => [
                    ...previous,
                    ...newProducts,
                ]);
            }

            console.log('Products response:', newProducts);


            setPage(pageNumber);

            setHasMore(
                pagination?.hasMore ?? false
            );
        } catch (error) {
            console.error(
                "Failed to fetch products:",
                error
            );

            setError(
                error.response?.data?.message ||
                "Failed to load products."
            );
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    
    // =========================================================
    // INITIAL FETCH
    // =========================================================

    useEffect(() => {
        fetchProducts(1);
    }, [adminPortal]);

    // =========================================================
    // LOAD MORE
    // =========================================================

    const handleLoadMore = () => {
        if (loadingMore || !hasMore) {
            return;
        }

        fetchProducts(page + 1);
    };

    // =========================================================
    // FILTER PRODUCTS
    // =========================================================

    const filteredProducts = useMemo(() => {
        let result = [...products];

        // -------------------------------------------------------
        // SEARCH
        // -------------------------------------------------------

        const searchValue =
            search.trim().toLowerCase();

        if (searchValue) {
            result = result.filter((product) => {
                const name =
                    product.name?.toLowerCase() || "";

                const productCategory =
                    product.category?.toLowerCase() || "";

                const description =
                    product.description?.toLowerCase() ||
                    "";

                return (
                    name.includes(searchValue) ||
                    productCategory.includes(searchValue) ||
                    description.includes(searchValue)
                );
            });
        }

        // -------------------------------------------------------
        // CATEGORY
        // -------------------------------------------------------

        if (category !== "All") {
            result = result.filter(
                (product) =>
                    product.category === category
            );
        }

        // -------------------------------------------------------
        // STOCK
        // -------------------------------------------------------

        if (stockFilter === "In Stock") {
            result = result.filter(
                (product) =>
                    product.isAvailable !== false &&
                    Number(product.quantity || 0) > 10
            );
        }

        if (stockFilter === "Low Stock") {
            result = result.filter(
                (product) =>
                    product.isAvailable !== false &&
                    Number(product.quantity || 0) > 0 &&
                    Number(product.quantity || 0) <= 10
            );
        }

        if (stockFilter === "Out of Stock") {
            result = result.filter(
                (product) =>
                    product.isAvailable === false ||
                    Number(product.quantity || 0) === 0
            );
        }

        // -------------------------------------------------------
        // RATING
        // -------------------------------------------------------

        if (ratingFilter > 0) {
            result = result.filter(
                (product) =>
                    Number(product.rating || 0) >=
                    ratingFilter
            );
        }

        // -------------------------------------------------------
        // PRICE
        // -------------------------------------------------------

        result = result.filter(
            (product) =>
                Number(product.price || 0) <=
                priceRange
        );

        // -------------------------------------------------------
        // SORT
        // -------------------------------------------------------

        if (sortBy === "price-low") {
            result.sort(
                (a, b) =>
                    Number(a.price || 0) -
                    Number(b.price || 0)
            );
        }

        if (sortBy === "price-high") {
            result.sort(
                (a, b) =>
                    Number(b.price || 0) -
                    Number(a.price || 0)
            );
        }

        if (sortBy === "rating") {
            result.sort(
                (a, b) =>
                    Number(b.rating || 0) -
                    Number(a.rating || 0)
            );
        }

        if (sortBy === "name") {
            result.sort((a, b) =>
                (a.name || "").localeCompare(
                    b.name || ""
                )
            );
        }

        if (sortBy === "newest") {
            result.sort(
                (a, b) =>
                    new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0)
            );
        }

        return result;
    }, [
        products,
        search,
        category,
        stockFilter,
        ratingFilter,
        priceRange,
        sortBy,
    ]);

    // =========================================================
    // CLEAR FILTERS
    // =========================================================

    const clearFilters = () => {
        setSearch("");
        setCategory("All");
        setStockFilter("All");
        setRatingFilter(0);
        setPriceRange(5000);
        setSortBy("newest");
    };

    // =========================================================
    // STOCK STATUS
    // =========================================================

    const getStockStatus = (product) => {
        const quantity = Number(
            product.quantity || 0
        );

        if (
            product.isAvailable === false ||
            quantity === 0
        ) {
            return {
                text: "Out of stock",
                className:
                    "border-red-100 bg-red-50 text-red-600",
            };
        }

        if (quantity <= 10) {
            return {
                text: `${quantity} left`,
                className:
                    "border-amber-100 bg-amber-50 text-amber-600",
            };
        }

        return {
            text: "In stock",
            className:
                "border-emerald-100 bg-emerald-50 text-emerald-600",
        };
    };

    // =========================================================
    // LOADING SKELETON
    // =========================================================

    const ProductSkeleton = () => {
        return (
            <div
                className="
          overflow-hidden
          rounded-3xl
          border
          border-slate-200
          bg-white
          shadow-sm
        "
            >
                <div
                    className="
            h-60
            animate-pulse
            bg-slate-100
          "
                />

                <div className="space-y-4 p-5">
                    <div
                        className="
              h-4
              w-2/3
              animate-pulse
              rounded
              bg-slate-100
            "
                    />

                    <div
                        className="
              h-3
              w-full
              animate-pulse
              rounded
              bg-slate-100
            "
                    />

                    <div
                        className="
              h-3
              w-4/5
              animate-pulse
              rounded
              bg-slate-100
            "
                    />

                    <div
                        className="
              h-8
              w-full
              animate-pulse
              rounded-xl
              bg-slate-100
            "
                    />
                </div>
            </div>
        );
    };

    // =========================================================
    // PRODUCT CARD
    // =========================================================

    const ProductCard = ({ product }) => {
        const stock = getStockStatus(product);

        return (
            <div
                className="
          group
          overflow-hidden
          rounded-3xl
          border
          border-slate-200
          bg-white
          shadow-sm
          transition-all
          duration-300
          hover:-translate-y-1
          hover:shadow-xl
        "
            >
                {/* =================================================
            IMAGE
        ================================================= */}

                <div
                    className="
            relative
            h-60
            overflow-hidden
            bg-slate-100
          "
                >
                    {product.imageUrl ? (
                        <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                            className="
                h-full
                w-full
                object-cover
                transition-transform
                duration-500
                group-hover:scale-105
              "
                        />
                    ) : (
                        <div
                            className="
                flex
                h-full
                w-full
                items-center
                justify-center
                text-5xl
              "
                        >
                            📦
                        </div>
                    )}

                    {/* CATEGORY */}

                    <span
                        className="
              absolute
              left-4
              top-4
              rounded-full
              bg-white/95
              px-3
              py-1.5
              text-[10px]
              font-bold
              text-slate-700
              shadow-sm
              backdrop-blur
            "
                    >
                        {product.category || "Other"}
                    </span>

                    {/* STOCK */}

                    <span
                        className={`
              absolute
              right-4
              top-4
              rounded-full
              border
              px-3
              py-1.5
              text-[10px]
              font-semibold
              ${stock.className}
            `}
                    >
                        {stock.text}
                    </span>

                    {/* ACTIONS */}

                    <div
                        className="
              absolute
              bottom-4
              right-4
              flex
              gap-2
              opacity-0
              translate-y-2
              transition-all
              duration-300
              group-hover:translate-y-0
              group-hover:opacity-100
            "
                    >
                        {/* VIEW */}

                        <button
                            type="button"
                            onClick={() =>
                                onView?.(product)
                            }
                            className="
                flex
                h-9
                w-9
                items-center
                justify-center
                rounded-xl
                bg-white
                text-xs
                shadow-lg
                transition
                hover:bg-slate-50
              "
                            title="View product"
                        >
                            👁️
                        </button>

                        {/* EDIT */}

                        <button
                            type="button"
                            onClick={() =>
                                onEdit?.(product)
                            }
                            className="
                flex
                h-9
                w-9
                items-center
                justify-center
                rounded-xl
                bg-white
                text-xs
                shadow-lg
                transition
                hover:bg-amber-50
              "
                            title="Edit product"
                        >
                            ✏️
                        </button>

                        {/* DELETE */}

                        <button
                            type="button"
                            onClick={() =>
                                onDelete?.(product)
                            }
                            className="
                flex
                h-9
                w-9
                items-center
                justify-center
                rounded-xl
                bg-white
                text-xs
                shadow-lg
                transition
                hover:bg-red-50
              "
                            title="Delete product"
                        >
                            🗑️
                        </button>
                    </div>
                </div>

                {/* =================================================
            PRODUCT DETAILS
        ================================================= */}

                <div className="p-5">
                    <div
                        className="
              flex
              items-start
              justify-between
              gap-4
            "
                    >
                        <div className="min-w-0">
                            <h3
                                className="
                  truncate
                  text-sm
                  font-bold
                  text-slate-900
                "
                            >
                                {product.name}
                            </h3>

                            <p
                                className="
                  mt-1
                  line-clamp-2
                  min-h-[40px]
                  text-xs
                  leading-5
                  text-slate-400
                "
                            >
                                {product.description ||
                                    "No description available."}
                            </p>
                        </div>

                        <span
                            className="
                shrink-0
                text-base
                font-bold
                text-slate-900
              "
                        >
                            ₹
                            {Number(
                                product.price || 0
                            ).toLocaleString("en-IN")}
                        </span>
                    </div>

                    {/* BOTTOM INFO */}

                    <div
                        className="
              mt-5
              flex
              items-center
              justify-between
              border-t
              border-slate-100
              pt-4
            "
                    >
                        {/* RATING */}

                        <div
                            className="
                flex
                items-center
                gap-1.5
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
                                    product.rating || 0
                                ).toFixed(1)}
                            </span>

                            <span
                                className="
                  text-[10px]
                  text-slate-400
                "
                            >
                                ({product.reviewCount || 0})
                            </span>
                        </div>

                        {/* QUANTITY */}

                        <span
                            className="
                text-[10px]
                font-medium
                text-slate-400
              "
                        >
                            {product.quantity || 0} available
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    // =========================================================
    // PAGE
    // =========================================================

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
            <div className="mx-auto max-w-7xl">

                {/* =================================================
            HEADER
        ================================================= */}

                <div
                    className="
            flex
            flex-col
            gap-5
            md:flex-row
            md:items-center
            md:justify-between
          "
                >
                    <div>
                        <div
                            className="
                flex
                items-center
                gap-3
              "
                        >
                            <div
                                className="
                  flex
                  h-12
                  w-12
                  items-center
                  justify-center
                  rounded-2xl
                  bg-gradient-to-br
                  from-amber-400
                  to-orange-500
                  text-xl
                  shadow-lg
                  shadow-amber-200
                "
                            >
                                📦
                            </div>

                            <div>
                                <h1
                                    className="
                    text-2xl
                    font-bold
                    tracking-tight
                    text-slate-900
                  "
                                >
                                    Products
                                </h1>

                                <p
                                    className="
                    mt-1
                    text-sm
                    text-slate-500
                  "
                                >
                                    Manage and organize your
                                    store products
                                </p>
                            </div>
                        </div>
                    </div>

                </div>

                {/* =================================================
            SEARCH + SORT
        ================================================= */}

                <div
                    className="
            mt-6
            flex
            flex-col
            gap-3
            sm:flex-row
          "
                >
                    {/* SEARCH */}

                    <div
                        className="
              relative
              flex-1
            "
                    >
                        <span
                            className="
                pointer-events-none
                absolute
                left-4
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
                        >
                            🔍
                        </span>

                        <input
                            type="text"
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            placeholder="Search products by name, category..."
                            className="
                h-12
                w-full
                rounded-2xl
                border
                border-slate-200
                bg-white
                pl-11
                pr-4
                text-sm
                text-slate-800
                shadow-sm
                outline-none
                transition
                placeholder:text-slate-400
                focus:border-amber-400
                focus:ring-4
                focus:ring-amber-100
              "
                        />
                    </div>

                    {/* SORT */}

                    <select
                        value={sortBy}
                        onChange={(e) =>
                            setSortBy(e.target.value)
                        }
                        className="
              h-12
              rounded-2xl
              border
              border-slate-200
              bg-white
              px-4
              text-sm
              font-semibold
              text-slate-600
              shadow-sm
              outline-none
              focus:border-amber-400
            "
                    >
                        <option value="newest">
                            Newest
                        </option>

                        <option value="price-low">
                            Price: Low to High
                        </option>

                        <option value="price-high">
                            Price: High to Low
                        </option>

                        <option value="rating">
                            Highest Rated
                        </option>

                        <option value="name">
                            Name A-Z
                        </option>
                    </select>
                </div>

                {/* =================================================
            ERROR
        ================================================= */}

                {error && (
                    <div
                        className="
              mt-5
              rounded-2xl
              border
              border-red-100
              bg-red-50
              px-4
              py-3
              text-sm
              text-red-600
            "
                    >
                        <div
                            className="
                flex
                items-center
                justify-between
                gap-4
              "
                        >
                            <span>
                                {error}
                            </span>

                            <button
                                type="button"
                                onClick={() =>
                                    fetchProducts(1)
                                }
                                className="
                  rounded-lg
                  bg-red-100
                  px-3
                  py-1.5
                  text-xs
                  font-semibold
                  text-red-700
                "
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                )}

                {/* =================================================
            MAIN
        ================================================= */}

                <div
                    className="
            mt-6
            grid
            gap-6
            lg:grid-cols-[240px_1fr]
          "
                >
                    {/* =================================================
              FILTER SIDEBAR
          ================================================= */}

                    <aside
                        className="
              h-fit
              rounded-3xl
              border
              border-slate-200
              bg-white
              p-5
              shadow-sm
              lg:sticky
              lg:top-6
            "
                    >
                        {/* FILTER HEADER */}

                        <div
                            className="
                flex
                items-center
                justify-between
              "
                        >
                            <div>
                                <h2
                                    className="
                    text-sm
                    font-bold
                    text-slate-900
                  "
                                >
                                    Filters
                                </h2>

                                <p
                                    className="
                    mt-1
                    text-[11px]
                    text-slate-400
                  "
                                >
                                    Refine products
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={clearFilters}
                                className="
                  text-[10px]
                  font-semibold
                  text-amber-600
                  hover:text-amber-700
                "
                            >
                                Clear all
                            </button>
                        </div>

                        {/* CATEGORY */}

                        <div
                            className="
                mt-6
                border-t
                border-slate-100
                pt-5
              "
                        >
                            <p
                                className="
                  text-xs
                  font-bold
                  text-slate-800
                "
                            >
                                Category
                            </p>

                            <div className="mt-3 space-y-2.5">
                                {categories.map((item) => {
                                    const count =
                                        item === "All"
                                            ? products.length
                                            : products.filter(
                                                (product) =>
                                                    product.category ===
                                                    item
                                            ).length;

                                    return (
                                        <label
                                            key={item}
                                            className="
                        flex
                        cursor-pointer
                        items-center
                        justify-between
                        text-xs
                      "
                                        >
                                            <div
                                                className="
                          flex
                          items-center
                          gap-2.5
                        "
                                            >
                                                <input
                                                    type="radio"
                                                    name="category"
                                                    checked={
                                                        category === item
                                                    }
                                                    onChange={() =>
                                                        setCategory(item)
                                                    }
                                                    className="
                            h-4
                            w-4
                            accent-amber-500
                          "
                                                />

                                                <span
                                                    className="
                            text-slate-600
                          "
                                                >
                                                    {item}
                                                </span>
                                            </div>

                                            <span
                                                className="
                          text-[10px]
                          text-slate-400
                        "
                                            >
                                                {count}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        {/* AVAILABILITY */}

                        <div
                            className="
                mt-6
                border-t
                border-slate-100
                pt-5
              "
                        >
                            <p
                                className="
                  text-xs
                  font-bold
                  text-slate-800
                "
                            >
                                Availability
                            </p>

                            <div className="mt-3 space-y-2.5">
                                {[
                                    "All",
                                    "In Stock",
                                    "Low Stock",
                                    "Out of Stock",
                                ].map((item) => (
                                    <label
                                        key={item}
                                        className="
                      flex
                      cursor-pointer
                      items-center
                      gap-2.5
                      text-xs
                    "
                                    >
                                        <input
                                            type="radio"
                                            name="stock"
                                            checked={
                                                stockFilter === item
                                            }
                                            onChange={() =>
                                                setStockFilter(item)
                                            }
                                            className="
                        h-4
                        w-4
                        accent-amber-500
                      "
                                        />

                                        <span
                                            className="
                        text-slate-600
                      "
                                        >
                                            {item}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* PRICE */}

                        <div
                            className="
                mt-6
                border-t
                border-slate-100
                pt-5
              "
                        >
                            <div
                                className="
                  flex
                  items-center
                  justify-between
                "
                            >
                                <p
                                    className="
                    text-xs
                    font-bold
                    text-slate-800
                  "
                                >
                                    Maximum Price
                                </p>

                                <span
                                    className="
                    text-xs
                    font-bold
                    text-amber-600
                  "
                                >
                                    ₹
                                    {priceRange.toLocaleString(
                                        "en-IN"
                                    )}
                                </span>
                            </div>

                            <input
                                type="range"
                                min="0"
                                max="5000"
                                step="100"
                                value={priceRange}
                                onChange={(e) =>
                                    setPriceRange(
                                        Number(e.target.value)
                                    )
                                }
                                className="
                  mt-4
                  w-full
                  accent-amber-500
                "
                            />

                            <div
                                className="
                  mt-2
                  flex
                  justify-between
                  text-[10px]
                  text-slate-400
                "
                            >
                                <span>₹0</span>
                                <span>₹5,000+</span>
                            </div>
                        </div>

                        {/* RATING */}

                        <div
                            className="
                mt-6
                border-t
                border-slate-100
                pt-5
              "
                        >
                            <p
                                className="
                  text-xs
                  font-bold
                  text-slate-800
                "
                            >
                                Rating
                            </p>

                            <div className="mt-3 space-y-1">
                                {[4, 3, 2, 1].map(
                                    (rating) => (
                                        <button
                                            key={rating}
                                            type="button"
                                            onClick={() =>
                                                setRatingFilter(
                                                    ratingFilter ===
                                                        rating
                                                        ? 0
                                                        : rating
                                                )
                                            }
                                            className={`
                        flex
                        w-full
                        items-center
                        gap-2
                        rounded-xl
                        px-2
                        py-2
                        text-left
                        transition
                        ${ratingFilter ===
                                                    rating
                                                    ? "bg-amber-50"
                                                    : "hover:bg-slate-50"
                                                }
                      `}
                                        >
                                            <span className="text-sm">
                                                <span className="text-amber-400">
                                                    {"★".repeat(
                                                        rating
                                                    )}
                                                </span>

                                                <span className="text-slate-200">
                                                    {"★".repeat(
                                                        5 - rating
                                                    )}
                                                </span>
                                            </span>

                                            <span
                                                className="
                          text-[10px]
                          text-slate-500
                        "
                                            >
                                                & up
                                            </span>
                                        </button>
                                    )
                                )}
                            </div>
                        </div>
                    </aside>

                    {/* =================================================
              PRODUCTS AREA
          ================================================= */}

                    <section>
                        {/* RESULT HEADER */}

                        <div
                            className="
                mb-4
                flex
                items-center
                justify-between
              "
                        >
                            <div>
                                <p
                                    className="
                    text-sm
                    font-bold
                    text-slate-900
                  "
                                >
                                    All Products
                                </p>

                                <p
                                    className="
                    mt-1
                    text-xs
                    text-slate-400
                  "
                                >
                                    Showing{" "}
                                    {filteredProducts.length}{" "}
                                    loaded products
                                </p>
                            </div>

                            <div
                                className="
                  hidden
                  rounded-full
                  bg-white
                  px-3
                  py-1.5
                  text-[10px]
                  font-semibold
                  text-slate-500
                  shadow-sm
                  sm:block
                "
                            >
                                {category === "All"
                                    ? "All Categories"
                                    : category}
                            </div>
                        </div>

                        {/* =================================================
                FIRST LOAD SKELETON
            ================================================= */}

                        {loading ? (
                            <div
                                className="
                  grid
                  grid-cols-1
                  gap-5
                  sm:grid-cols-2
                  xl:grid-cols-3
                "
                            >
                                {Array.from({
                                    length: 6,
                                }).map((_, index) => (
                                    <ProductSkeleton
                                        key={index}
                                    />
                                ))}
                            </div>
                        ) : filteredProducts.length ===
                            0 ? (
                            /* =================================================
                                EMPTY STATE
                            ================================================= */

                            <div
                                className="
                  rounded-3xl
                  border
                  border-slate-200
                  bg-white
                  px-6
                  py-20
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
                    bg-slate-100
                    text-2xl
                  "
                                >
                                    📦
                                </div>

                                <h3
                                    className="
                    mt-4
                    text-sm
                    font-bold
                    text-slate-800
                  "
                                >
                                    No products found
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
                                    Try changing your search
                                    or filters.
                                </p>

                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="
                    mt-5
                    rounded-xl
                    bg-amber-500
                    px-4
                    py-2
                    text-xs
                    font-semibold
                    text-white
                    transition
                    hover:bg-amber-600
                  "
                                >
                                    Clear Filters
                                </button>
                            </div>
                        ) : (
                            <>
                                {/* =================================================
                    PRODUCT GRID
                ================================================= */}

                                <div
                                    className="
                    grid
                    grid-cols-1
                    gap-5
                    sm:grid-cols-2
                    xl:grid-cols-3
                  "
                                >
                                    {filteredProducts.map(
                                        (product) => (
                                            <ProductCard
                                                key={product._id}
                                                product={product}
                                            />
                                        )
                                    )}
                                </div>

                                {/* =================================================
                    LOAD MORE
                ================================================= */}

                                {hasMore && (
                                    <div className="mt-10 flex justify-center">
                                        <button
                                            type="button"
                                            onClick={
                                                handleLoadMore
                                            }
                                            disabled={loadingMore}
                                            className="
                        flex
                        min-w-[180px]
                        items-center
                        justify-center
                        gap-2
                        rounded-2xl
                        border
                        border-slate-200
                        bg-white
                        px-6
                        py-3
                        text-sm
                        font-semibold
                        text-slate-700
                        shadow-sm
                        transition-all
                        hover:border-amber-300
                        hover:bg-amber-50
                        hover:text-amber-700
                        hover:shadow-md
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                      "
                                        >
                                            {loadingMore ? (
                                                <>
                                                    <span
                                                        className="
                              h-4
                              w-4
                              animate-spin
                              rounded-full
                              border-2
                              border-slate-300
                              border-t-amber-500
                            "
                                                    />

                                                    Loading...
                                                </>
                                            ) : (
                                                <>
                                                    Load More

                                                    <span className="text-base">
                                                        ↓
                                                    </span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}

                                {/* ALL PRODUCTS LOADED */}

                                {!hasMore &&
                                    products.length > 0 && (
                                        <div
                                            className="
                        mt-10
                        text-center
                      "
                                        >
                                            <div
                                                className="
                          mx-auto
                          mb-2
                          h-px
                          max-w-xs
                          bg-slate-200
                        "
                                            />

                                            <p
                                                className="
                          pt-2
                          text-xs
                          text-slate-400
                        "
                                            >
                                                You've reached the
                                                end of your products.
                                            </p>
                                        </div>
                                    )}
                            </>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Products;