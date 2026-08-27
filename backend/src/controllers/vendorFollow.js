// controllers/wishlistController.js

import { HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import { VendorFollow } from "../model/vendorFollow.js";
import { Vendor } from "../model/vendor.js";
import { User } from "../model/user.js";
import { mapIds } from "../utils/mapIds.js";



// helper function to convert id to objectId
const parseIds = (value) =>
    typeof value === 'string'
        ? value.split(',').map((id) => new mongoose.Types.ObjectId(id.trim()))
        : Array.isArray(value)
            ? value.map((id) =>
                typeof id === 'string' ? new mongoose.Types.ObjectId(id.trim()) : id
            )
            : [];

const parseId = (id) =>
    typeof id === 'string' ? new mongoose.Types.ObjectId(id.trim()) : id;


export const followVendor = asyncHandler(async (req, res) => {
    const vendorId = parseId(req.params.id);
    const reqUserId = parseId(req.userId);

    console.log("Follow Vendor - Vendor ID:", vendorId);
    console.log("Follow Vendor - User ID:", reqUserId);

    // Validate vendor exists
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
        throw new HTTP404Error("Vendor not found");
    }

    // Validate user exists
    const user = await User.findById(reqUserId);
    if (!user) {
        throw new HTTP404Error("User not found");
    }

    // Check if already following
    const existingFollow = await VendorFollow.findOne({ user: reqUserId, vendor: vendorId });
    if (existingFollow) {
        return res.status(200).json({
            success: true,
            isFollowing: true,
            message: "Already following this vendor."
        });
    }

    // Create new follow relationship
    const newFollow = new VendorFollow({
        user: reqUserId,
        vendor: vendorId
    });

    await newFollow.save();

    // Update vendor's follower count
    await Vendor.findByIdAndUpdate(vendorId, {
        $inc: { followers: 1 }
    });

    res.status(201).json({
        success: true,
        isFollowing: true,
        message: "Vendor followed successfully."
    });
});


export const unfollowVendor = asyncHandler(async (req, res) => {
    const vendorId = parseId(req.params.id);
    const reqUserId = parseId(req.userId);

    console.log("Unfollow Vendor - Vendor ID:", vendorId);
    console.log("Unfollow Vendor - User ID:", reqUserId);

    // Check if the follow relationship exists
    const follow = await VendorFollow.findOneAndDelete({
        user: reqUserId,
        vendor: vendorId
    });

    if (!follow) {
        // If not following, return success but indicate not following
        return res.status(200).json({
            success: true,
            isFollowing: false,
            message: "Not following this vendor."
        });
    }

    // Update vendor's follower count
    await Vendor.findByIdAndUpdate(vendorId, {
        $inc: { followers: -1 }
    });

    res.status(200).json({
        success: true,
        isFollowing: false,
        message: "Vendor unfollowed successfully."
    });
});


export const getFollowedVendors = asyncHandler(async (req, res) => {
    const userId = parseId(req.params.id);
    const reqUserId = parseId(req.userId);
    if (!userId.equals(reqUserId)) {
        throw new HTTP422Error("You can only fetch your own followed vendors.");
    }
    const follows = await VendorFollow.find({ user: reqUserId }).populate({
        path:
            "vendor", select: 'vendorName _id vendorLogo vendorPhone vendorEmail'
    });
    const followedVendors = follows.map(follow => follow.vendor);
    res.status(200).json({ success: true, message: "Followed vendors fetched successfully.", data: mapIds(followedVendors) });
});

export const getVendorFollowers = asyncHandler(async (req, res) => {
    const vendorId = parseId(req.params.id);
    const reqUserId = parseId(req.userId);
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
        throw new HTTP404Error("Vendor not found");
    }
    if (!vendor.vendorUsers.some(u => u.equals(reqUserId))) {
        throw new HTTP422Error("You are not authorized to view followers of this vendor.");
    }
    const follows = await VendorFollow.find({ vendor: vendorId }).populate({ path: "user", select: 'name email _id phone' });
    const followers = follows.map(follow => follow.user);
    res.status(200).json({ success: true, message: "Vendor followers fetched successfully.", data: mapIds(followers) });
});


export const checkIsFollowing = asyncHandler(async (req, res) => {
    const vendorId = parseId(req.params.id);
    const reqUserId = parseId(req.userId);
    const follow = await VendorFollow.findOne({ user: reqUserId, vendor: vendorId });
    const isFollowing = !!follow;

    // Return the isFollowing status
    res.status(200).json({
        success: true,
        isFollowing,
        message: isFollowing ? 'User is following this vendor' : 'User is not following this vendor',
        data: { isFollowing }
    });
});