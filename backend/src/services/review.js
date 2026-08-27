import { HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import { Review } from "../model/review.js";
import { Product } from "../model/product.js";
import { Service } from "../model/service.js";
import { User } from "../model/user.js";
import { createReviewSchema, updateReviewSchema, vendorReplySchema } from "../validators/reviewSchema.js";
import { isAdmin } from "../helpers/isAdminCheckHelper.js";



export const createReviewService = async (reqBody) => {
    try {
        // Validate request body
        const parsed = createReviewSchema.safeParse(reqBody);
        if (!parsed.success) {
            throw new HTTP422Error(
                parsed.error.errors.map(e => e.path.join('.')).join(', ')
            );
        }
        const data = parsed.data;

        // Check if user is provided
        if (!data.user) {
            throw new HTTP404Error("User not found or not authenticated");
        }

        // Check if reviewable item exists
        let reviewableItem;
        if (data.reviewableModel === "Product") {
            reviewableItem = await Product.findById(data.reviewable);
        } else if (data.reviewableModel === "Service") {
            reviewableItem = await Service.findById(data.reviewable);
        } else {
            throw new HTTP404Error("Invalid reviewable model");
        }

        if (!reviewableItem) {
            throw new HTTP404Error(
                `${data.reviewableModel} not found with id ${data.reviewable}`
            );
        }

        // Optional: check if user already reviewed this item
        const existing = await Review.findOne({
            user: data.user,
            reviewable: data.reviewable,
            reviewableModel: data.reviewableModel,
        });
        if (existing) {
            throw new HTTP422Error("You already reviewed this item");
        }

        // Create the review
        const review = await Review.create(data);

        // Update rating (only if reviewable is Product, but you can extend for Service similarly)
        const oldTotal = reviewableItem.rating?.totalRating || 0;
        const oldAvg = reviewableItem.rating?.averageRating || 0;

        const newTotal = oldTotal + 1;
        const newAvg = (oldAvg * oldTotal + data.rating) / newTotal;

        reviewableItem.rating = {
            totalRating: newTotal,
            averageRating: newAvg,
        };

        await reviewableItem.save();

        return review;

    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            throw new HTTP422Error(messages.join(', '));
        }
        throw error;
    }
};

export const getReviewsByReviewableIdService = async (reviewableId, reviewableModel, {
    page = 1,
    size = 10,
    sortField = 'createdAt',
    sortOrder = 'desc'
} = {}) => {
    try {
        if (!reviewableModel || !['Product', 'Service'].includes(reviewableModel)) {
            throw new HTTP422Error("Invalid reviewable model. Must be 'Product' or 'Service'");
        }

        const filter = {
            reviewable: reviewableId,
            reviewableModel: reviewableModel
        };

        const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
        const skip = (page - 1) * size;
        const limit = parseInt(size, 10);

        const reviews = await Review.find(filter)
            .populate('user', 'name email')
            .sort(sort)
            .skip(skip)
            .limit(limit);

        const totalRecords = await Review.countDocuments(filter);

        return {
            reviews,
            totalRecords,
            pagination: {
                page: Number.parseInt(page),
                size: Number.parseInt(size),
                totalPages: Math.ceil(totalRecords / Number.parseInt(size))
            }
        };

    } catch (error) {
        throw error;
    }
};
export const getReviewsByReviewableIdAndUserIdService = async (reviewableId, reviewableModel, userId) => {
    try {
        if (!reviewableModel || !['Product', 'Service'].includes(reviewableModel)) {
            throw new HTTP422Error("Invalid reviewable model. Must be 'Product' or 'Service'");
        }

        const filter = {
            reviewable: reviewableId,
            reviewableModel: reviewableModel,
            user: userId
        };

        const review = await Review.findOne(filter)
            .populate('user', 'name email');

        if (!review) {
            return null;
        }
        return review;
    } catch (error) {
        throw error;
    }
};



// // Get all reviews with filtering and pagination
// export const getAllReviews = async ({
//     page = 1,
//     size = 10,
//     rating,
//     reviewableModel,
//     reviewable,
//     user,
//     sortField = 'createdAt',
//     sortOrder = 'desc'
// }) => {
//     const filter = {};

//     if (rating) filter.rating = rating;
//     if (reviewableModel) filter.reviewableModel = reviewableModel;
//     if (reviewable) filter.reviewable = reviewable;
//     if (user) filter.user = user;

//     const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
//     const skip = (page - 1) * size;
//     const limit = parseInt(size, 10);

//     const reviews = await Review.find(filter)
//         .populate('user', 'firstName lastName email')
//         .populate('reviewable')
//         .sort(sort)
//         .skip(skip)
//         .limit(limit);

//     const totalRecords = await Review.countDocuments(filter);

//     return { reviews, totalRecords };
// };

// // Get review by ID
// export const getReviewById = async (id) => {
//     const review = await Review.findById(id)
//         .populate('user', 'firstName lastName email')
//         .populate('reviewable');

//     if (!review) {
//         throw new HTTP404Error('Review not found');
//     }

//     return review;
// };

// Edit review "update rating and comment only"
export const updateReviewService = async (id, updateData, userId) => {
    console.log("=== UPDATE REVIEW FUNCTION CALLED ===");
    console.log("Review ID:", id);
    console.log("User ID:", userId);
    console.log("Update Data:", updateData);

    // Validate input
    const parsed = updateReviewSchema.safeParse(updateData);
    if (!parsed.success) {
        console.log("Validation failed:", parsed.error.errors);
        throw new HTTP422Error(
            parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
        );
    }

    console.log("Validation passed, finding review...");

    // Find review
    const review = await Review.findById(id);
    if (!review) {
        console.log("Review not found for ID:", id);
        throw new HTTP404Error('Review not found');
    }

    console.log("Review found:", {
        _id: review._id,
        userId: review.user,
        reviewableModel: review.reviewableModel,
        reviewable: review.reviewable,
        currentRating: review.rating
    });

    // Check ownership
    if (review.user.toString() !== userId) {
        console.log("Ownership check failed. Review user:", review.user.toString(), "Request user:", userId);
        throw new HTTP422Error('You can only update your own reviews');
    }

    console.log("Ownership check passed");

    const oldRating = review.rating;
    const newRating = parsed.data.rating ?? review.rating;

    console.log("Rating change - Old:", oldRating, "New:", newRating);

    // Update review (rating + comment only)
    review.rating = newRating;
    review.comment = parsed.data.comment ?? review.comment;
    await review.save();

    console.log("Review saved successfully");
    console.log("review.reviewableModel:", review.reviewableModel);
    console.log("reviewable:", review.reviewable);

    // Update product/service rating efficiently
    if (review.reviewableModel === 'Product') {
        const product = await Product.findById(review.reviewable);
        if (product) {
            // Make sure product has rating initialized
            if (typeof product.rating.totalRating !== 'number') product.rating.totalRating = 0;
            if (typeof product.rating.averageRating !== 'number') product.rating.averageRating = 0;

            // Recalculate rating without fetching all reviews again
            console.log("oldAvg:", product.rating.averageRating);
            console.log("old Rating:", oldRating);
            console.log("new Rating:", newRating);
            console.log("n:", product.rating.totalRating);
            // Formula: newAvg = (oldAvg * n - oldRating + newRating) / n
            if (product.rating.totalRating > 0) {
                product.rating.averageRating =
                    (product.rating.averageRating * product.rating.totalRating - oldRating + newRating) /
                    product.rating.totalRating;
            }

            await product.save();
        }
    } else if (review.reviewableModel === 'Service') {
        const service = await Service.findById(review.reviewable);
        if (service) {
            // Make sure service has rating initialized
            if (typeof service.rating?.totalRating !== 'number') {
                service.rating = { totalRating: 0, averageRating: 0 };
            }
            if (typeof service.rating.averageRating !== 'number') service.rating.averageRating = 0;

            // Recalculate rating for service
            console.log("Service oldAvg:", service.rating.averageRating);
            console.log("old Rating:", oldRating);
            console.log("new Rating:", newRating);
            console.log("n:", service.rating.totalRating);
            // Formula: newAvg = (oldAvg * n - oldRating + newRating) / n
            if (service.rating.totalRating > 0) {
                service.rating.averageRating =
                    (service.rating.averageRating * service.rating.totalRating - oldRating + newRating) /
                    service.rating.totalRating;
            }

            await service.save();
        }
    }

    // Return updated review with populated user
    const updatedReview = await Review.findById(id)
        .populate('user', 'firstName lastName email');

    return updatedReview;
};

// Delete review
export const deleteReviewService = async (id, userId) => {
    console.log("=== DELETE REVIEW FUNCTION CALLED ===");
    console.log("Review ID:", id);
    console.log("User ID:", userId);

    const review = await Review.findById(id);
    if (!review) {
        console.log("Review not found for ID:", id);
        throw new HTTP404Error('Review not found');
    }

    console.log("Review found:", {
        _id: review._id,
        userId: review.user,
        reviewableModel: review.reviewableModel,
        reviewable: review.reviewable,
        rating: review.rating
    });

    // Check if the user is the owner of the review or user,role is admin
    const user = await User.findById(userId);
    if (review.user.toString() !== userId && !isAdmin(user)) {
        console.log("Authorization failed. Review user:", review.user.toString(), "Request user:", userId, "User role:", user?.role);
        throw new HTTP422Error('You can only delete your own reviews');
    }

    console.log("Authorization passed, proceeding with rating recalculation...");

    // Store review data before deletion for rating recalculation
    const deletedRating = review.rating;
    const reviewableModel = review.reviewableModel;
    const reviewableId = review.reviewable;

    // Delete the review first
    await Review.findByIdAndDelete(id);
    console.log("Review deleted successfully");

    // Recalculate rating for product/service
    if (reviewableModel === 'Product') {
        const product = await Product.findById(reviewableId);
        if (product && product.rating) {
            console.log("Recalculating product rating...");
            console.log("Current product rating:", product.rating);
            console.log("Deleted rating:", deletedRating);

            const currentTotal = product.rating.totalRating || 0;
            const currentAvg = product.rating.averageRating || 0;

            if (currentTotal > 1) {
                // Recalculate: newAvg = (oldAvg * oldTotal - deletedRating) / newTotal
                const newTotal = currentTotal - 1;
                const newAvg = (currentAvg * currentTotal - deletedRating) / newTotal;

                product.rating = {
                    totalRating: newTotal,
                    averageRating: newAvg
                };

                console.log("New product rating:", product.rating);
            } else {
                // If this was the last review, reset rating
                product.rating = {
                    totalRating: 0,
                    averageRating: 0
                };
                console.log("Last review deleted, rating reset to 0");
            }

            await product.save();
            console.log("Product rating updated successfully");
        }
    } else if (reviewableModel === 'Service') {
        const service = await Service.findById(reviewableId);
        if (service && service.rating) {
            console.log("Recalculating service rating...");
            console.log("Current service rating:", service.rating);
            console.log("Deleted rating:", deletedRating);

            const currentTotal = service.rating.totalRating || 0;
            const currentAvg = service.rating.averageRating || 0;

            if (currentTotal > 1) {
                // Recalculate: newAvg = (oldAvg * oldTotal - deletedRating) / newTotal
                const newTotal = currentTotal - 1;
                const newAvg = (currentAvg * currentTotal - deletedRating) / newTotal;

                service.rating = {
                    totalRating: newTotal,
                    averageRating: newAvg
                };

                console.log("New service rating:", service.rating);
            } else {
                // If this was the last review, reset rating
                service.rating = {
                    totalRating: 0,
                    averageRating: 0
                };
                console.log("Last review deleted, service rating reset to 0");
            }

            await service.save();
            console.log("Service rating updated successfully");
        }
    }

    console.log("Delete review process completed successfully");
    return { success: true, message: 'Review deleted successfully' };
};

// Add vendor reply
export const addVendorReplyService = async (id, replyData, userId) => {
    const parsed = vendorReplySchema.safeParse(replyData);
    if (!parsed.success) {
        throw new HTTP422Error(
            parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
        );
    }

    const review = await Review.findById(id);
    if (!review) {
        throw new HTTP404Error('Review not found');
    }

    // Get user information
    const user = await User.findById(userId).populate('vendor');
    if (!user || (user.role !== 'vendor_user' && !isAdmin(user))) {
        throw new HTTP422Error('Only vendors can reply to reviews');
    }

    // Check if user is admin or the vendor owns the reviewable item
    if (isAdmin(user)) {
        // Admin can reply to any review
    } else {
        // Check if vendor owns the product/service being reviewed
        let reviewableItem;
        if (review.reviewableModel === 'Product') {
            reviewableItem = await Product.findById(review.reviewable);
            if (!reviewableItem) {
                throw new HTTP404Error('Product not found');
            }
            // Check if vendor owns this product
            if (reviewableItem.vendor.toString() !== user.vendor.id.toString()) {
                throw new HTTP422Error('You can only reply to reviews of your own products');
            }
        } else if (review.reviewableModel === 'Service') {
            reviewableItem = await Service.findById(review.reviewable);
            if (!reviewableItem) {
                throw new HTTP404Error('Service not found');
            }
            // Check if vendor owns this service
            if (reviewableItem.vendor.toString() !== user.vendor.id.toString()) {
                throw new HTTP422Error('You can only reply to reviews of your own services');
            }
        } else {
            throw new HTTP422Error('Invalid reviewable model');
        }
    }

    const updatedReview = await Review.findByIdAndUpdate(
        id,
        {
            vendorReply: {
                message: parsed.data.message,
                repliedAt: new Date()
            }
        },
        { new: true, runValidators: true }
    ).populate('user', 'firstName lastName email');

    return updatedReview;
};

// Update vendor reply
export const updateVendorReplyService = async (id, replyData, userId) => {
    const parsed = vendorReplySchema.safeParse(replyData);
    if (!parsed.success) {
        throw new HTTP422Error(
            parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
        );
    }

    const review = await Review.findById(id);
    if (!review) {
        throw new HTTP404Error('Review not found');
    }

    if (!review.vendorReply) {
        throw new HTTP404Error('No vendor reply found to update');
    }

    // Get user information
    const user = await User.findById(userId).populate('vendor');
    if (!user || user.role !== 'vendor_user') {
        throw new HTTP422Error('Only vendors can update vendor replies');
    }

    // Check if vendor owns the product/service being reviewed
    let reviewableItem;
    if (review.reviewableModel === 'Product') {
        reviewableItem = await Product.findById(review.reviewable);
        if (!reviewableItem) {
            throw new HTTP404Error('Product not found');
        }
        if (reviewableItem.vendor.toString() !== user.vendor.id.toString()) {
            throw new HTTP422Error('You can only update replies to reviews of your own products');
        }
    } else if (review.reviewableModel === 'Service') {
        reviewableItem = await Service.findById(review.reviewable);
        if (!reviewableItem) {
            throw new HTTP404Error('Service not found');
        }
        if (reviewableItem.vendor.toString() !== user.vendor.id.toString()) {
            throw new HTTP422Error('You can only update replies to reviews of your own services');
        }
    }

    const updatedReview = await Review.findByIdAndUpdate(
        id,
        {
            vendorReply: {
                message: parsed.data.message,
                repliedAt: new Date()
            }
        },
        { new: true, runValidators: true }
    ).populate('user', 'firstName lastName email');

    return updatedReview;
};

// Delete vendor reply
export const deleteVendorReplyService = async (id, userId) => {
    const review = await Review.findById(id);
    if (!review) {
        throw new HTTP404Error('Review not found');
    }

    if (!review.vendorReply) {
        throw new HTTP404Error('No vendor reply found to delete');
    }

    // Get user information
    const user = await User.findById(userId).populate('vendor');
    if (!user || user.role !== 'vendor_user') {
        throw new HTTP422Error('Only vendors can delete vendor replies');
    }

    // Check if vendor owns the product/service being reviewed
    let reviewableItem;
    if (review.reviewableModel === 'Product') {
        reviewableItem = await Product.findById(review.reviewable);
        if (!reviewableItem) {
            throw new HTTP404Error('Product not found');
        }
        if (reviewableItem.vendor.toString() !== user.vendor.id.toString()) {
            throw new HTTP422Error('You can only delete replies to reviews of your own products');
        }
    } else if (review.reviewableModel === 'Service') {
        reviewableItem = await Service.findById(review.reviewable);
        if (!reviewableItem) {
            throw new HTTP404Error('Service not found');
        }
        if (reviewableItem.vendor.toString() !== user.vendor.id.toString()) {
            throw new HTTP422Error('You can only delete replies to reviews of your own services');
        }
    }

    const updatedReview = await Review.findByIdAndUpdate(
        id,
        {
            $unset: { vendorReply: 1 }
        },
        { new: true, runValidators: true }
    ).populate('user', 'firstName lastName email');

    return updatedReview;
};

// export const editVendorReply = async(id, )

// // Get user's reviews
// exports.getUserReviews = async (userId, {
//     page = 1,
//     size = 10,
//     rating,
//     reviewableModel,
//     sortField = 'createdAt',
//     sortOrder = 'desc'
// }) => {
//     const filter = { user: userId };

//     if (rating) filter.rating = rating;
//     if (reviewableModel) filter.reviewableModel = reviewableModel;

//     const sort = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
//     const skip = (page - 1) * size;
//     const limit = parseInt(size, 10);

//     const reviews = await Review.find(filter)
//         .populate('reviewable')
//         .sort(sort)
//         .skip(skip)
//         .limit(limit);

//     const totalRecords = await Review.countDocuments(filter);

//     return { reviews, totalRecords };
// };
