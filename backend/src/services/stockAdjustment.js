import mongoose from "mongoose";
import { Product } from "../model/product.js";
import { StockAdjustment } from "../model/stockAdjustment.js";
import { User } from "../model/user.js";
import { HTTP400Error, HTTP401Error, HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import { isAdmin } from "../helpers/isAdminCheckHelper.js";
import { mapIds } from "../utils/mapIds.js";
import { getSystemUserId } from "../config/systemUser.js";

export const createStockAdjustmentService = async ({ reqUserId, body }) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { adjustmentType, adjustmentReason, note, items, vendor } = body;

        let reqUser;
        let vendorIdToUse;

        if (reqUserId === getSystemUserId()) {
            // System user must pass vendorId in body
            if (!vendor) throw new HTTP400Error("Vendor ID is required for system user");
            vendorIdToUse = vendor;
        } else {
            // Fetch the user and populate vendor
            reqUser = await User.findById(reqUserId).populate("vendor").session(session);
            if (!reqUser) throw new HTTP401Error("User not found");

            const isAdminUser = isAdmin(reqUser);
            const isVendorUser = reqUser.role === "vendor_user";

            if (!isAdminUser && !isVendorUser) throw new HTTP401Error("Unauthorized");

            if (isVendorUser) {
                if (!reqUser.vendor?._id) throw new HTTP400Error("Vendor user has no associated vendor");
                vendorIdToUse = reqUser.vendor._id.toString();
            } else {
                // Admin user must pass vendorId
                if (!body.vendorId) throw new HTTP400Error("Vendor ID is required for admin user");
                vendorIdToUse = body.vendorId;
            }
        }

        // ---- Validate that products belong to the vendor ----
        if (reqUserId !== getSystemUserId()) {
            const productIds = items.map((item) =>
                mongoose.Types.ObjectId.isValid(item.product) ? new mongoose.Types.ObjectId(item.product) : item.product
            );

            const products = await Product.find({ _id: { $in: productIds } })
                .select("vendor")
                .session(session);

            const invalidProduct = products.find((p) => p.vendor.toString() !== vendorIdToUse);
            if (invalidProduct)
                throw new HTTP422Error("All products must belong to the same vendor as the user");
        }

        // ---- Check stock for deduction ----
        if (adjustmentType === "deduction") {
            for (const item of items) {
                const product = await Product.findById(item.product).populate("variants").session(session);
                if (!product) throw new HTTP404Error("Product not found");

                if (item.variant) {
                    const variant = product.variants.find((v) => v._id.toString() === item.variant.toString());
                    if (!variant) throw new HTTP404Error(`Variant not found for product ${product.name}`);
                    if (variant.quantity < item.quantity)
                        throw new HTTP400Error(`Insufficient stock for variant ${variant.name}`);
                } else {
                    if (product.quantity < item.quantity) throw new HTTP400Error(`Insufficient stock for product ${product.name}`);
                }
            }
        }

        // ---- Apply stock adjustments ----
        for (const item of items) {
            const product = await Product.findById(item.product).session(session);
            if (!product) continue;

            const delta = adjustmentType === "deduction" ? -item.quantity : item.quantity;

            if (item.variant) {
                const variant = product.variants.find((v) => v._id.toString() === item.variant.toString());
                if (!variant) throw new HTTP404Error(`Variant not found for product ${product.name}`);
                variant.quantity += delta;
                if (variant.quantity < 0) throw new HTTP400Error(`Stock cannot go negative for variant ${variant.name}`);
                product.quantity = product.variants.reduce((sum, v) => sum + (v.quantity || 0), 0);
            } else {
                product.quantity += delta;
                if (product.quantity < 0) throw new HTTP400Error(`Stock cannot go negative for product ${product.name}`);
            }

            await product.save({ session });
        }

        // ---- Prepare items for stock adjustment record ----
        const processedItems = items.map((item) => {
            const obj = { product: item.product, quantity: item.quantity };
            if (item.variant) obj.variant = item.variant;
            return obj;
        });

        // ---- Create stock adjustment ----
        const newAdjustment = new StockAdjustment({
            adjustmentType,
            adjustmentReason,
            note,
            vendor: mongoose.Types.ObjectId.createFromHexString(vendorIdToUse),
            items: processedItems,
            createdBy: reqUserId,
        });

        await newAdjustment.save({ session });

        await session.commitTransaction();
        session.endSession();

        return mapIds(newAdjustment);
    } catch (error) {
        console.error("Stock Adjustment Error:", error);
        await session.abortTransaction();
        session.endSession();
        throw error;
    }
};
