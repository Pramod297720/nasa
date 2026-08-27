
import asyncHandler from "express-async-handler";
import { HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import { Cart } from "../model/cart.js";
import { Product } from "../model/product.js";
import { mapIds } from "../utils/mapIds.js";
import { fetchProductAndVariant } from "../services/product.js";

/**
 * Helper function to manually populate variant data from product.variants subdocuments
 * Since variants are subdocuments, we can't use Mongoose populate() directly
 */
const populateCartVariants = (cart) => {
    return cart.items.map(item => {
        const itemObj = item.toObject();
        if (itemObj.variant && itemObj.product && itemObj.product.variants) {
            const variantData = itemObj.product.variants.find(v => {
                const variantId = v._id || v.id;
                return variantId.toString() === itemObj.variant.toString();
            });
            itemObj.variant = variantData || itemObj.variant;
        }
        return itemObj;
    });
};

export const getCart = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.userId })
        .populate({
            path: "items.product",
            populate: {
                path: "vendor",
            }
        });

    if (!cart) {
        return res.json({ success: true, message: "Cart fetched successfully.", data: [] });
    }

    const populatedItems = populateCartVariants(cart);
    res.json({ success: true, message: "Cart fetched successfully.", data: mapIds(populatedItems) });
});
export const getCartItemCount = asyncHandler(async (req, res) => {
    // return unique item count in cart
    const cart = await Cart.findOne({ user: req.userId });
    const itemCount = cart ? cart.items.length : 0;
    res.json({ success: true, message: "Cart item count fetched successfully.", data: { itemCount: mapIds(itemCount) } });
});


export const addToCart = asyncHandler(async (req, res) => {
    let { productId, variantId = null, quantity = 1 } = req.body;

    const product = await Product.findById(productId);
    if (!product) throw new HTTP404Error("Product not found");

    // Auto-select default variant if product has variants but no variantId provided
    if (!variantId && product.variants && product.variants.length > 0) {
        // First try to use defaultVariant
        if (product.defaultVariant && product.defaultVariant._id) {
            variantId = product.defaultVariant._id.toString();
        } else {
            // If no defaultVariant, use the first variant marked as default
            const defaultVariant = product.variants.find(v => v.isDefaultVariant === true);
            if (defaultVariant) {
                variantId = defaultVariant._id.toString();
            } else {
                // If no default marked, use first active variant
                const firstActiveVariant = product.variants.find(v => v.status === 'active');
                if (firstActiveVariant) {
                    variantId = firstActiveVariant._id.toString();
                } else {
                    throw new HTTP422Error("Product has variants but no active variant available");
                }
            }
        }
    }

    // Determine price based on variant or product
    let priceAtAddition = product.price;
    let selectedVariant = null;

    if (variantId) {
        selectedVariant = product.variants.id(variantId);
        if (!selectedVariant) throw new HTTP404Error("Variant not found");
        priceAtAddition = selectedVariant.price;

        // Check variant stock
        if (selectedVariant.quantity < quantity) {
            throw new HTTP422Error(`Insufficient stock for this variant. Only ${selectedVariant.quantity} available.`);
        }
    } else {
        // Check product stock if no variant
        if (product.quantity < quantity) {
            throw new HTTP422Error(`Insufficient stock. Only ${product.quantity} available.`);
        }
    }

    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) {
        cart = new Cart({ user: req.userId, items: [] });
    }

    // Find item if already exists (same product + same variant)
    const existingItem = cart.items.find(
        (item) =>
            item.product.toString() === productId &&
            (item.variant?.toString() || null) === (variantId || null)
    );

    if (existingItem) {
        // Increase quantity, keep old price
        existingItem.quantity += quantity;
    } else {
        // Add new item with snapshot price
        cart.items.push({
            product: productId,
            variant: variantId,
            quantity,
            priceAtAddition, // snapshot now
        });
    }

    await cart.save();
    await cart.populate("items.product");

    const populatedItems = populateCartVariants(cart);
    const data = mapIds({ ...cart.toObject(), items: populatedItems })

    res.status(200).json({
        success: true,
        message: variantId ? "Product with variant added to cart" : "Product added to cart",
        data: data,
    });
});
export const updateCartItem = asyncHandler(async (req, res) => {
    const { productId, variantId = null, quantity } = req.body;

    if (quantity < 1) {
        throw new HTTP422Error("Quantity must be at least 1");
    }

    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) {
        throw new HTTP404Error("Cart not found");
    }

    // Find the specific item (matching both product and variant)
    const item = cart.items.find(
        (item) =>
            item.product.toString() === productId &&
            (item.variant?.toString() || null) === (variantId || null)
    );
    if (!item) {
        throw new HTTP404Error("Product not in cart");
    }

    // Verify stock availability
    const product = await Product.findById(productId);
    if (!product) throw new HTTP404Error("Product not found");

    if (variantId) {
        const variant = product.variants.id(variantId);
        if (!variant) throw new HTTP404Error("Variant not found");
        if (variant.quantity < quantity) {
            throw new HTTP422Error(`Insufficient stock for this variant. Only ${variant.quantity} available.`);
        }
    } else {
        if (product.quantity < quantity) {
            throw new HTTP422Error(`Insufficient stock. Only ${product.quantity} available.`);
        }
    }

    item.quantity = quantity;
    await cart.save();

    await cart.populate("items.product");

    const populatedItems = populateCartVariants(cart);
    const data = mapIds({ ...cart.toObject(), items: populatedItems })

    res.status(200).json({
        success: true,
        message: "Cart item updated successfully",
        data: data,
    });
});

/**
 * @desc Remove item from cart
 * @route DELETE /cart/:productId or DELETE /cart/:productId/:variantId
 * @access Private
 */
export const removeFromCart = asyncHandler(async (req, res) => {
    const { productId, variantId } = req.params;

    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) {
        throw new HTTP404Error("Cart not found");
    }

    // Find item matching both product and variant (if provided)
    const exists = cart.items.some(
        (item) =>
            item.product.toString() === productId &&
            (variantId ? item.variant?.toString() === variantId : !item.variant)
    );
    if (!exists) {
        throw new HTTP404Error("Product not in cart");
    }

    // Remove the specific item
    cart.items = cart.items.filter(
        (item) => !(
            item.product.toString() === productId &&
            (variantId ? item.variant?.toString() === variantId : !item.variant)
        )
    );
    await cart.save();

    await cart.populate("items.product");

    const populatedItems = populateCartVariants(cart);
    const data = mapIds({ ...cart.toObject(), items: populatedItems })

    res.status(200).json({
        success: true,
        message: "Product removed from cart",
        data: data,
    });
});

/**
 * @desc Clear all items from cart
 * @route DELETE /cart/clear/all
 * @access Private
 */
export const clearCart = asyncHandler(async (req, res) => {
    const cart = await Cart.findOne({ user: req.userId });
    if (!cart) {
        throw new HTTP404Error("Cart not found");
    }

    cart.items = [];
    await cart.save();

    res.status(200).json({
        success: true,
        message: "Cart cleared successfully",
        data: mapIds(cart),
    });
});



const validateCart = async (userId) => {
    const cart = await Cart.findOne({ user: userId }).populate({
        path: "items.product",
        select: "name price quantity variants sku status",
    });
    if (!cart || cart.items.length === 0) throw new HTTP404Error("Cart is empty");
    const validatedItems = [];
    for (const item of cart.items) {
        const { product, variant } = await fetchProductAndVariant(item);
        // Determine status
        let status = "ok";
        if (product.status === "inactive") {
            status = "product_inactive";
        } else if (variant?.status === "inactive") {
            status = "variant_inactive";
        } else {
            const availableQty = variant ? variant.quantity : product.quantity;
            if (item.quantity > availableQty) {
                status = "insufficient_stock";
            }
        }
        validatedItems.push({
            productId: product._id,
            variantId: variant?._id || null,
            name: product.name,
            sku: variant ? variant.sku : product.sku,
            price: variant ? variant.price || product.price : product.price,
            cartQuantity: item.quantity,
            availableQuantity: variant ? variant.quantity : product.quantity,
            status,
        });
    }
    return validatedItems;
};

export const getCartValidation = async (req, res, next) => {
    try {
        const validatedItems = await validateCart(req.userId);
        res.status(200).json({
            success: true,
            message: "Cart items validated",
            data: validatedItems,
        });
    } catch (err) {
        next(err);
    }
};
