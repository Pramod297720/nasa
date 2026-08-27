
import asyncHandler from "express-async-handler";
import { createReviewService, deleteVendorReplyService, updateVendorReplyService, addVendorReplyService, deleteReviewService, updateReviewService, getReviewsByReviewableIdAndUserIdService, getReviewsByReviewableIdService } from "../services/review.js";
import { User } from "../model/user.js";
import { createReviewSchema, updateReviewSchema, vendorReplySchema, reviewQuerySchema } from "../validators/reviewSchema.js";
import { mapIds } from "../utils/mapIds.js";

// Create a new review
export const createReview = asyncHandler(async (req, res) => {
    const reqBody = { ...req.body, user: req.userId };
    const data = await createReviewService(reqBody);
    res.status(201).json({
        success: true,
        message: 'Review created successfully',
        data: mapIds(data)
    });
});

// Get reviews by reviewable ID (Product or Service)
// GET /reviews/:type/:id
export const getReviewsByReviewableId = asyncHandler(async (req, res) => {
    const { id, type } = req.params;
    const {
        page = 1,
        size = 10,
        sortField = 'createdAt',
        sortOrder = 'desc'
    } = req.query;

    const paginationParams = {
        page: parseInt(page),
        size: parseInt(size),
        sortField,
        sortOrder
    };

    const result = await getReviewsByReviewableIdService(id, type, paginationParams);
    res.json({
        success: true,
        message: 'Reviews retrieved successfully',
        data: mapIds(result.reviews),
        pagination: {
            totalRecords: result.totalRecords,
            page: result.pagination.page,
            size: result.pagination.size,
            totalPages: result.pagination.totalPages
        }
    });
});

export const getReviewsByReviewableIdAndUserId = asyncHandler(async (req, res) => {
    const { id, type } = req.params;
    const reqUserId = req.userId;

    const review = await getReviewsByReviewableIdAndUserIdService(id, type, reqUserId);
    res.json({
        success: true,
        message: 'Review retrieved successfully',
        data: mapIds(review),
    });
});

export const updateReview = asyncHandler(async (req, res) => {
    const updatedReview = await updateReviewService(req.params.id, req.body, req.userId);
    res.json({
        success: true,
        message: 'Review updated successfully',
        data: mapIds(updatedReview)
    });
});
export const deleteReview = asyncHandler(async (req, res) => {
    await deleteReviewService(req.params.id, req.userId);
    res.json({
        success: true,
        message: 'Review deleted successfully'
    });
});
export const addVendorReply = async (req, res, next) => {
    const { id } = req.params;
    const reqUserId = req.userId;
    const reqBody = req.body;
    const response = await addVendorReplyService(id, reqBody, reqUserId);
    res.status(200).json({
        success: true,
        message: "Vendor reply added successfully",
        data: mapIds(response)
    });
}

export const updateVendorReply = async (req, res, next) => {
    const { id } = req.params;
    const reqUserId = req.userId;
    const reqBody = req.body;
    const response = await updateVendorReplyService(id, reqBody, reqUserId);
    res.status(200).json({
        success: true,
        message: "Vendor reply updated successfully",
        data: mapIds(response)
    });
}
export const deleteVendorReply = async (req, res, next) => {
    const { id } = req.params;
    const reqUserId = req.userId;
    const response = await deleteVendorReplyService(id, reqUserId);
    res.status(200).json({
        success: true,
        message: "Vendor reply deleted successfully",
        data: mapIds(response)
    });
}

// // Get all reviews with filtering and pagination
// exports.getAllReviews = asyncHandler(async (req, res) => {
//     const reqUserId = req.userId;
//     const reqUser = await User.findById(reqUserId);

//     if (!reqUser) {
//         return res.status(401).json({ message: "Unauthorized: Requesting user not found" });
//     }

//     const isAdmin = reqUser.role === "admin" || reqUser.role === "super_admin";

//     if (!isAdmin) {
//         return res.status(403).json({ message: "Unauthorized access. Admin access required." });
//     }

//     const queryParams = reviewQuerySchema.parse(req.query);
//     const { reviews, totalRecords } = await getAllReviews(queryParams);

//     res.json({
//         success: true,
//         message: 'Reviews retrieved successfully',
//         data: reviews,
//         pagination: {
//             totalRecords,
//             page: queryParams.page,
//             size: queryParams.size,
//             totalPages: Math.ceil(totalRecords / queryParams.size)
//         }
//     });
// });

// // Get review by ID
// exports.getReviewById = asyncHandler(async (req, res) => {
//     const review = await getReviewById(req.params.id);
//     res.json({
//         success: true,
//         message: 'Review retrieved successfully',
//         data: review
//     });
// });

// // Update review (only by the user who created it)
// exports.updateReview = asyncHandler(async (req, res) => {
//     const updatedReview = await updateReview(req.params.id, req.body, req.userId);
//     res.json({
//         success: true,
//         message: 'Review updated successfully',
//         data: updatedReview
//     });
// });

// // Delete review
// exports.deleteReview = asyncHandler(async (req, res) => {
//     await deleteReview(req.params.id, req.userId);
//     res.json({
//         success: true,
//         message: 'Review deleted successfully'
//     });
// });

// // Add vendor reply to review
// exports.addVendorReply = asyncHandler(async (req, res) => {
//     const updatedReview = await addVendorReply(req.params.id, req.body, req.userId);
//     res.json({
//         success: true,
//         message: 'Vendor reply added successfully',
//         data: updatedReview
//     });
// });

// // Get user's own reviews
// exports.getMyReviews = asyncHandler(async (req, res) => {
//     const queryParams = reviewQuerySchema.parse(req.query);
//     const { reviews, totalRecords } = await getUserReviews(req.userId, queryParams);

//     res.json({
//         success: true,
//         message: 'Your reviews retrieved successfully',
//         data: reviews,
//         pagination: {
//             totalRecords,
//             page: queryParams.page,
//             size: queryParams.size,
//             totalPages: Math.ceil(totalRecords / queryParams.size)
//         }
//     });
// });

