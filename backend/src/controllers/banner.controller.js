import { Banner } from "../model/banner.js";
import { createBannerSchema, updateBannerSchema } from "../validators/banner.validator.js";
import { mapIds } from "../utils/mapIds.js";

export const createBanner = async (req, res) => {
    const validatedData = createBannerSchema.parse(req.body);

    const banner = await Banner.create({
        ...validatedData,
        createdBy: req.userId,
    });

    res.status(201).json({
        success: true,
        message: "Banner created successfully",
        data: mapIds(banner),
    });
};


export const updateBanner = async (req, res) => {
    const validatedData = updateBannerSchema.parse(req.body);

    const banner = await Banner.findByIdAndUpdate(
        req.params.id,
        {
            ...validatedData,
            updatedBy: req.userId,
        },
        {
            new: true,
            runValidators: true,
        }
    );

    if (!banner) {
        return res.status(404).json({
            success: false,
            message: "Banner not found",
        });
    }

    res.json({
        success: true,
        message: "Banner updated successfully",
        data: mapIds(banner),
    });
};


export const getAllBanners = async (req, res) => {
    const filters = {};
    if (req.query.activeOnly === "true") {
        const now = new Date();
        filters.isActive = true;
        filters.position = req.query.position || "home_hero";
        filters.$and = [
            { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
            { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
        ];
    }

    const banners = await Banner.find(filters)
        .populate("createdBy", "name email")
        .sort({
            displayOrder: 1,
            createdAt: -1,
        });

    res.json({
        success: true,
        count: banners.length,
        data: mapIds(banners),
    });
};


export const getBannerById = async (req, res) => {
    const banner = await Banner.findById(req.params.id)
        .populate("createdBy", "name email")
        .populate("updatedBy", "name email");

    if (!banner) {
        return res.status(404).json({
            success: false,
            message: "Banner not found",
        });
    }

    res.json({
        success: true,
        data: mapIds(banner),
    });
};


export const deleteBanner = async (req, res) => {
    const banner = await Banner.findById(req.params.id);

    if (!banner) {
        return res.status(404).json({
            success: false,
            message: "Banner not found",
        });
    }

    await Banner.findByIdAndDelete(req.params.id);

    res.json({
        success: true,
        message: "Banner deleted permanently",
    });
};

export const incrementViewCount = async (req, res) => {
    const banner = await Banner.findByIdAndUpdate(
        req.params.id,
        {
            $inc: {
                viewCount: 1,
            },
        },
        {
            new: true,
        }
    );

    if (!banner) {
        return res.status(404).json({
            success: false,
            message: "Banner not found",
        });
    }

    res.json({
        success: true,
        viewCount: banner.viewCount,
    });
};


export const incrementClickCount = async (req, res) => {
    const banner = await Banner.findByIdAndUpdate(
        req.params.id,
        {
            $inc: {
                clickCount: 1,
            },
        },
        {
            new: true,
        }
    );

    if (!banner) {
        return res.status(404).json({
            success: false,
            message: "Banner not found",
        });
    }

    res.json({
        success: true,
        clickCount: banner.clickCount,
    });
};
