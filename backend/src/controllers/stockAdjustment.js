
import { StockAdjustment } from "../model/stockAdjustment.js";
import { User } from "../model/user.js";
import { Product } from "../model/product.js";
import { HTTP404Error, HTTP401Error, HTTP400Error, HTTP422Error } from "../errors/httpErrors.js";
import mongoose from "mongoose";
import { Vendor } from "../model/vendor.js";
import { mapIds } from "../utils/mapIds.js";
import { isAdmin } from "../helpers/isAdminCheckHelper.js";

import { createStockAdjustmentService } from "../services/stockAdjustment.js";

export const createStockAdjustment = async (req, res, next) => {
    try {
        const data = await createStockAdjustmentService({ reqUserId: req.userId, body: req.body });
        res.status(201).json({
            success: true,
            message: "Stock adjustment created successfully",
            data,
        });
    } catch (error) {
        next(error); // centralized error handling
    }
};

// export const createStockAdjustment = async (req, res, next) => {
//     const session = await mongoose.startSession();
//     session.startTransaction();

//     try {
//         const { adjustmentType, adjustmentReason, note, items, vendorId } = req.body;
//         const reqUserId = req.userId;

//         const reqUser = await User.findById(reqUserId).populate('vendor').session(session);
//         if (!reqUser) {
//             await session.abortTransaction();
//             throw new HTTP401Error('User not found');
//         }

//         const isAdminUser = isAdmin(reqUser);
//         const isVendorUser = reqUser.role === 'vendor_user';

//         if (!isAdminUser && !isVendorUser) {
//             await session.abortTransaction();
//             throw new HTTP401Error('Unauthorized');
//         }

//         let vendorIdToUse = vendorId;
//         if (isVendorUser) {
//             if (!reqUser.vendor?.id) {
//                 await session.abortTransaction();
//                 throw new HTTP400Error('Requesting user has no associated vendor');
//             }
//             vendorIdToUse = reqUser.vendor.id.toString();
//         }

//         // Convert productIds to ObjectId for query
//         const productIds = items.map(item => mongoose.Types.ObjectId.isValid(item.product) ? new mongoose.Types.ObjectId(item.product) : item.product);
//         const products = await Product.find({ _id: { $in: productIds } }).select('vendor').session(session);

//         const invalidProduct = products.find(prod => prod.vendor.toString() !== vendorIdToUse);
//         if (invalidProduct) {
//             await session.abortTransaction();
//             throw new HTTP422Error('All products must belong to the same vendor as the user');
//         }

//         // Pre-check for stock availability if deduction
//         if (adjustmentType === 'deduction') {
//             for (const item of items) {
//                 const productId = mongoose.Types.ObjectId.isValid(item.product) ? new mongoose.Types.ObjectId(item.product) : item.product;
//                 const product = await Product.findById(productId).populate('variants').session(session);
//                 if (!product) {
//                     await session.abortTransaction();
//                     throw new HTTP404Error('Product not found');
//                 }

//                 if (item.variant) {
//                     const itemVariantId = mongoose.Types.ObjectId.isValid(item.variant) ? item.variant.toString() : item.variant;
//                     const variant = product.variants.find(v => {
//                         const variantId = v._id ? v._id.toString() : (v.id ? v.id.toString() : '');
//                         return variantId === itemVariantId;
//                     });
//                     if (!variant) {
//                         await session.abortTransaction();
//                         return res.status(404).json({ message: 'Variant not found for the product' });
//                     }
//                     if (variant.quantity < item.quantity) {
//                         await session.abortTransaction();
//                         return res.status(400).json({ message: `Insufficient stock for variant ${variant.name}` });
//                     }
//                 } else {
//                     if (product.quantity < item.quantity) {
//                         await session.abortTransaction();
//                         return res.status(400).json({ message: `Insufficient stock for product ${product.name}` });
//                     }
//                 }
//             }
//         }

//         // Apply stock changes
//         console.log("FORNTEND SENT ITEMS:", items);
//         for (const item of items) {
//             const productId = mongoose.Types.ObjectId.isValid(item.product) ? new mongoose.Types.ObjectId(item.product) : item.product;
//             const product = await Product.findById(productId).session(session);
//             if (!product) continue;

//             const delta = adjustmentType === 'deduction' ? -item.quantity : item.quantity;
//             console.log("ITEM VARIANT:", item.variant);
//             console.log("PRODUCT DATA:", product);
//             if (item.variant) {
//                 const itemVariantId = mongoose.Types.ObjectId.isValid(item.variant) ? item.variant.toString() : item.variant;
//                 const variantIndex = product.variants.findIndex(v => {
//                     console.log("CHECKING VARIANT:", v.id.toString());
//                     console.log("COMPARING TO ITEM VARIANT ID:", itemVariantId);
//                     const variantId = v.id ? v.id.toString() : (v.id ? v.id.toString() : '');
//                     return variantId === itemVariantId;
//                 });

//                 if (variantIndex === -1) {
//                     await session.abortTransaction();
//                     return res.status(404).json({ message: 'Variant not found for the product' });
//                 }

//                 // Update variant quantity
//                 product.variants[variantIndex].quantity += delta;

//                 if (product.variants[variantIndex].quantity < 0) {
//                     await session.abortTransaction();
//                     return res.status(400).json({ message: `Stock cannot go negative for variant ${product.variants[variantIndex].name}` });
//                 }

//                 // Recalculate total product quantity from all variants
//                 product.quantity = product.variants.reduce((sum, v) => sum + (v.quantity || 0), 0);
//             } else {
//                 product.quantity += delta;

//                 if (product.quantity < 0) {
//                     await session.abortTransaction();
//                     return res.status(400).json({ message: `Stock cannot go negative for product ${product.name}` });
//                 }
//             }

//             await product.save({ session });
//         }

//         // Convert variant IDs to ObjectId
//         const processedItems = items.map(item => {
//             const processedItem = {
//                 product: item.product,
//                 quantity: item.quantity
//             };

//             // Only add variant if it exists and is a valid ObjectId string
//             if (item.variant && mongoose.Types.ObjectId.isValid(item.variant)) {
//                 processedItem.variant = new mongoose.Types.ObjectId(item.variant);
//             }

//             return processedItem;
//         });

//         const newAdjustment = new StockAdjustment({
//             adjustmentType,
//             adjustmentReason,
//             note,
//             vendor: vendorIdToUse,
//             items: processedItems,
//             createdBy: reqUserId,
//         });

//         await newAdjustment.save({ session });

//         await session.commitTransaction();
//         session.endSession();

//         return res.status(201).json({
//             success: true,
//             message: 'Stock adjustment created successfully',
//             data: mapIds(newAdjustment),
//         });

//     } catch (error) {
//         console.error('Error creating stock adjustment:', error);
//         await session.abortTransaction();
//         session.endSession();
//         next(error);
//     }
// };

// GET /stock-adjustments?adjustmentType=deduction&search=Milk&page=1&limit=10

export const getStockAdjustments = async (req, res, next) => {
    try {
        const { page = 1, limit = 10, adjustmentType, search, vendorId } = req.query;
        const skip = (Number.parseInt(page) - 1) * Number.parseInt(limit);

        const matchStage = {};

        if (adjustmentType) {
            matchStage.adjustmentType = adjustmentType;
        }

        const currentUser = await User.findById(req.userId).populate('vendor');
        console.log('Current User:', currentUser);
        if (!currentUser) {
            throw new HTTP401Error('User not found');
        }

        if (currentUser?.vendor?._id) {
            matchStage.vendor = new mongoose.Types.ObjectId(currentUser.vendor._id);
        } else {
            if (vendorId) {
                if (!mongoose.Types.ObjectId.isValid(vendorId)) {
                    throw new HTTP404Error('Invalid vendor ID format');
                }
                const vendorExists = await Vendor.findById(vendorId);
                if (!vendorExists) {
                    throw new HTTP404Error('Vendor not found');
                }
                matchStage.vendor = new mongoose.Types.ObjectId(vendorId);
            }
        }


        const pipeline = [
            { $match: matchStage },
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: Number.parseInt(limit) },
            // Lookup vendor
            {
                $lookup: {
                    from: 'vendors',
                    localField: 'vendor',
                    foreignField: '_id',
                    as: 'vendor'
                }
            },
            {
                $unwind: {
                    path: '$vendor',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'createdBy',
                    foreignField: '_id',
                    as: 'createdBy'
                }
            },
            {
                $unwind: {
                    path: '$createdBy',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $addFields: {
                    'createdBy': {
                        _id: '$createdBy._id',
                        name: '$createdBy.name',
                        role: '$createdBy.role'
                    }
                }
            },

            {
                $lookup: {
                    from: 'products',
                    localField: 'items.product',
                    foreignField: '_id',
                    as: 'productDetails'
                }
            },

            // Optional: filter after lookups if search provided
            ...(search
                ? [{
                    $match: {
                        $or: [
                            { 'productDetails.name': { $regex: search, $options: 'i' } },
                            { 'productDetails.variants.name': { $regex: search, $options: 'i' } },
                            { 'adjustmentReason': { $regex: search, $options: 'i' } },
                            { 'note': { $regex: search, $options: 'i' } }
                        ]
                    }
                }]
                : []
            )
        ];

        const results = await StockAdjustment.aggregate(pipeline);

        const total = await StockAdjustment.countDocuments(matchStage);

        console.log('Total stock adjustments found:', results);
        console.log('Total count:', total);
        console.log('Pipeline:', JSON.stringify(pipeline, null, 2));
        return res.status(200).json({
            success: true,
            data: mapIds(results),
            meta: {
                total,
                page: Number.parseInt(page),
                limit: Number.parseInt(limit),
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching stock adjustments with product search:', error);
        next(error);
    }
};



export const getStockAdjustmentById = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid ID format.' });
        }

        const stockAdjustment = await StockAdjustment.findById(id)
            .populate('createdBy', 'name role') // Optional: populate creator
            .populate('vendor', 'vendorName') // Populate vendor name
            .populate('items.product', 'name sku variants quantity')    // Populate product with variants
            .lean(); // Use lean for better performance since we're just reading

        if (!stockAdjustment) {
            return res.status(404).json({ success: false, message: 'Stock Adjustment not found' });
        }

        // Manually match variants to items since variants are embedded
        if (stockAdjustment.items) {
            stockAdjustment.items = stockAdjustment.items.map(item => {
                if (item.variant && item.product && Array.isArray(item.product.variants)) {
                    const itemVariantId = item.variant ? item.variant.toString() : '';
                    const variant = item.product.variants.find(v => {
                        if (!v) return false;
                        let variantId = '';
                        if (v._id) variantId = v._id.toString();
                        else if (v.id) variantId = v.id.toString();
                        return variantId === itemVariantId;
                    });
                    if (variant) {
                        item.variantDetails = {
                            id: variant._id ? variant._id.toString() : (variant.id ? variant.id.toString() : ''),
                            name: variant.name,
                            sku: variant.sku
                        };
                    }
                }
                return item;
            });
        }

        return res.status(200).json({ success: true, data: mapIds(stockAdjustment) });
    } catch (error) {
        console.error('Error fetching stock adjustment by ID:', error);
        next(error);
    }
};
