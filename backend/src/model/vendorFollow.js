import mongoose from "mongoose";

const VendorFollowSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        vendor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vendor",
            required: true,
        },
    },
    { timestamps: true }
);

// prevent duplicate follows
VendorFollowSchema.index({ user: 1, vendor: 1 }, { unique: true });

// for leaderboard / stats speed
VendorFollowSchema.index({ vendor: 1 });


export const VendorFollow = mongoose.model('VendorFollow', VendorFollowSchema);