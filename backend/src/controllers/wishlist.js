// controllers/wishlistController.js

import { Product } from "../model/product.js";
import { Wishlist } from "../model/wishlist.js";
import { HTTP404Error, HTTP422Error, HTTP403Error } from "../errors/httpErrors.js";
import asyncHandler from "express-async-handler";

// Helper function to get or create user's wishlist
const getOrCreateWishlist = async (userId) => {
    let wishlist = await Wishlist.findOne({ user: userId });

    if (!wishlist) {
        wishlist = new Wishlist({
            user: userId,
            products: []
        });
        await wishlist.save();
    }

    return wishlist;
};


export const getWishlist = asyncHandler(async (req, res) => {
    try {
        // Get pagination and filter parameters from query
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        // Ensure user is authenticated
        if (!req.userId) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required',
                data: {
                    products: [],
                    total: 0,
                    totalPages: 0,
                    currentPage: page
                }
            });
        }

        // Get or create wishlist for the authenticated user and populate products
        let wishlist = await Wishlist.findOne({ user: req.userId })
            .populate({
                path: 'products',
                match: { status: 'active' } // Only include active products
            });

        if (!wishlist) {
            // If no wishlist exists for the user, create an empty one
            wishlist = new Wishlist({
                user: req.userId,
                products: []
            });
            await wishlist.save();

            return res.json({
                success: true,
                message: 'Wishlist is empty',
                data: {
                    products: [],
                    total: 0,
                    totalPages: 0,
                    currentPage: page
                }
            });
        }

        // Apply search filter if provided
        let filteredProducts = [...wishlist.products];

        if (req.query.search) {
            const searchRegex = new RegExp(req.query.search, 'i');
            filteredProducts = filteredProducts.filter(product =>
                product?.name?.match(searchRegex)
            );
        }

        // Apply sorting
        if (req.query.sort === 'price_asc') {
            filteredProducts.sort((a, b) => (a.price || 0) - (b.price || 0));
        } else if (req.query.sort === 'price_desc') {
            filteredProducts.sort((a, b) => (b.price || 0) - (a.price || 0));
        } else {
            // Default sort by newest (already sorted by createdAt: -1 in populate)
            filteredProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        }

        // Apply price filters
        if (req.query.minPrice) {
            const minPrice = parseFloat(req.query.minPrice);
            filteredProducts = filteredProducts.filter(product => (product.price || 0) >= minPrice);
        }

        if (req.query.maxPrice) {
            const maxPrice = parseFloat(req.query.maxPrice);
            filteredProducts = filteredProducts.filter(product => (product.price || 0) <= maxPrice);
        }

        // Apply category filter if provided
        if (req.query.category) {
            filteredProducts = filteredProducts.filter(product =>
                product.category && product.category.toString() === req.query.category
            );
        }

        // Calculate pagination
        const total = filteredProducts.length;
        const totalPages = Math.ceil(total / limit);

        // Apply pagination
        const paginatedProducts = filteredProducts.slice(skip, skip + limit);

        res.json({
            success: true,
            message: 'Wishlist fetched successfully.',
            data: {
                products: paginatedProducts,
                total,
                totalPages,
                currentPage: page
            }
        });
    } catch (error) {
        console.error('Error in getWishlist:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch wishlist',
            error: error.message
        });
    }
});


export const addToWishlist = asyncHandler(async (req, res) => {
    const { productId } = req.body;

    // Ensure user is authenticated
    if (!req.userId) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required',
            data: null
        });
    }

    // Check if product exists and is active
    const product = await Product.findOne({ _id: productId, status: 'active' });
    if (!product) {
        throw new HTTP404Error("Product not found or not available");
    }

    // Get or create wishlist for the user
    let wishlist = await Wishlist.findOne({ user: req.userId });
    if (!wishlist) {
        wishlist = new Wishlist({
            user: req.userId,
            products: []
        });
    }

    // Check if product already exists in wishlist
    const productExists = wishlist.products.some(p => p.toString() === productId);
    if (productExists) {
        const populatedWishlist = await Wishlist.findById(wishlist._id).populate('products');
        return res.status(200).json({
            success: true,
            message: "Product is already in your wishlist",
            data: populatedWishlist
        });
    }

    // Add product to wishlist and save
    wishlist.products.push(productId);
    await wishlist.save();

    // Get the updated wishlist with populated products
    const updatedWishlist = await Wishlist.findById(wishlist._id).populate('products');

    res.status(200).json({
        success: true,
        message: "Product added to wishlist",
        data: updatedWishlist
    });
});

export const syncWishlist = asyncHandler(async (req, res) => {
    const { productIds } = req.body;

    if (!Array.isArray(productIds)) {
        throw new HTTP422Error("ProductIds must be an array");
    }

    let wishlist = await Wishlist.findOne({ user: req.userId })
    if (!wishlist) {
        wishlist = new Wishlist({ user: req.userId, products: [] });
    }

    const merged = new Set([...wishlist.products.map(p => p.toString()), ...productIds]);
    wishlist.products = [...merged];
    await wishlist.save();

    res.status(200).json({ success: true, message: "Wishlist synced", data: wishlist });
});


export const removeFromWishlist = asyncHandler(async (req, res) => {
    const productId = req.params.productId;

    // Ensure user is authenticated
    if (!req.userId) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required',
            data: null
        });
    }

    // Find the user's wishlist
    let wishlist = await Wishlist.findOne({ user: req.userId });
    if (!wishlist) {
        return res.status(404).json({
            success: false,
            message: "Wishlist not found"
        });
    }

    // Check if product is in wishlist
    const productIndex = wishlist.products.findIndex(p => p.toString() === productId);
    if (productIndex === -1) {
        return res.status(404).json({
            success: false,
            message: "Product not found in wishlist"
        });
    }

    // Remove product from wishlist
    wishlist.products.splice(productIndex, 1);
    await wishlist.save();

    // Populate the products for the response
    const populatedWishlist = await Wishlist.findById(wishlist._id).populate('products');

    res.status(200).json({
        success: true,
        message: "Product removed from wishlist",
        data: populatedWishlist
    });
});


export const clearWishlist = asyncHandler(async (req, res) => {
    const wishlist = await Wishlist.findOne({ user: req.userId });
    if (!wishlist) {
        return res.status(404).json({ success: false, message: "Wishlist not found" });
    }

    wishlist.products = [];
    await wishlist.save();

    res.status(200).json({
        success: true,
        message: "Wishlist cleared",
        data: wishlist
    });
});

export const checkProductInWishlist = asyncHandler(async (req, res) => {
    const productId = req.params.productId;
    if (!productId) {
        throw new HTTP422Error("Product ID is required");
    }

    const wishlist = await Wishlist.findOne({
        user: req.userId,
        products: { $in: [productId] }
    });
    console.log(wishlist);

    const exists = !!wishlist;

    res.status(200).json({
        success: true,
        message: "Product check completed",
        data: { inWishlist: exists }
    });
});
