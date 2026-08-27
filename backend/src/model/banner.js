import mongoose from "mongoose";
const bannerSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
        },

        subtitle: {
            type: String,
            trim: true,
            default: "",
        },

        description: {
            type: String,
            trim: true,
            default: "",
        },

        desktopImage: {
            type: String,
            required: true,
            trim: true,
        },

        mobileImage: {
            type: String,
            trim: true,
            default: "",
        },

        buttonText: {
            type: String,
            trim: true,
            default: "",
        },

        buttonLink: {
            type: String,
            trim: true,
            default: "",
        },

        position: {
            type: String,
            enum: [
                "home_hero",
                "home_secondary",
                "category",
                "promotion",
            ],
            default: "home_hero",
        },

        displayOrder: {
            type: Number,
            default: 0,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        clickCount: {
            type: Number,
            default: 0,
        },

        viewCount: {
            type: Number,
            default: 0,
        },

        startDate: {
            type: Date,
        },

        endDate: {
            type: Date,
        },

        autoplayEnabled: {
            type: Boolean,
            default: true,
        },

        autoplayDelay: {
            type: Number,
            default: 5000,
            min: 2000,
            max: 30000,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
    }
);

bannerSchema.index({
    isActive: 1,
    position: 1,
    displayOrder: 1,
});

bannerSchema.index({ isActive: 1, position: 1, startDate: 1, endDate: 1 });

export const Banner = mongoose.model("Banner", bannerSchema);
