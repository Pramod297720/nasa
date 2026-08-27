import mongoose from "mongoose";


const reviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User", // customer who gave the review
            required: true,
        },
        reviewable: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
            refPath: "reviewableModel", // Product or Service
        },
        reviewableModel: {
            type: String,
            required: true,
            enum: ["Product", "Service"], // allowed models
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },
        comment: {
            type: String,
            trim: true,
        },

        vendorReply: {
            message: { type: String, trim: true },
            repliedAt: { type: Date },
        },
    },
    {
        timestamps: true, // createdAt & updatedAt
    }
);

export const Review = mongoose.model("Review", reviewSchema);