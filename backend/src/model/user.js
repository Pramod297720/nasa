import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"
import excludeSystemUser from "../plugins/excludeSystemUser.js";
import { createAddressSchema } from "../schemas/address.schema.js";

const locationAddressSchema = createAddressSchema({ includeDefault: true });

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },

    email: {
        type: String,
        required: true,
        unique: true,
    },

    phone: {
        type: String,
        required: false,
    },

    password: {
        type: String,
        required: false,
    },

    oauthProvider: {
        type: String,
        enum: ['google', 'facebook', null],
        default: null,
    },

    oauthId: {
        type: String,
        default: null,
    },

    addresses: [locationAddressSchema],

    dateOfBirth: {
        type: Date,
    },

    gender: {
        type: String,
        enum: ['male', 'female', 'other'],
        lowercase: true,
        required: false
    },
    refreshToken: {
        type: String,
        required: false,
    },
    resetPasswordToken: {
        type: String,
        required: false,
    },
    resetPasswordSentAt: {
        type: Date,
        required: false,
    },
    verificationToken: {
        type: String,
        required: false,
    },
    verificationTokenSentAt: {
        type: Date,
        required: false,
    },
    verifiedDate: {
        type: Date,
        required: false,
    },
    role: {
        type: String,
        enum: ['customer', 'admin', 'super_admin', 'vendor_user', 'system'
        ],
        default: 'customer',
    },
    panNumber: {
        type: String,
        match: /^\d{9}$/,
        unique: true,
        sparse: true,
    },
    vendor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
        required: false,
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'inactive',
    },
    markedForDeletion: {
        type: Boolean,
        default: false,
    },
    deletionDate: {
        type: Date,
        default: null,
    },
}, { timestamps: true });


userSchema.plugin(softDeleteFilter);
userSchema.plugin(excludeSystemUser);
userSchema.index({ _id: 1, "addresses.isDefault": 1 });

export const User = mongoose.model('User', userSchema);
