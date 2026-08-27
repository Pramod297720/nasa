import mongoose from "mongoose";
import softDeleteFilter from "../plugins/softDeleteFilter.js"

const tenDigitRegex = /^\d{10}$/;
const email_check = /^[\w-.]+@([\w-]+\.)+[\w-]{2,}$/;


const brandSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },

        logo: {
            url: { type: String, trim: true },
            publicId: { type: String, trim: true },
            resourceType: {
                type: String,
                enum: ['image'],
                default: 'image',
            },

            altText: { type: String, trim: true },
        },

        description: { type: String, trim: true },

        phone: {
            type: String,
            required: [true, 'Phone number is required'],
            trim: true,
            match: [tenDigitRegex, 'Phone number must be exactly 10 digits'],
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            unique: true,
            match: [email_check, 'Invalid email address'],
        },

        status: {
            type: String,
            enum: ['active', 'inactive'],
            default: 'active',
        },

        markedForDeletion: {
            type: Boolean,
            default: false,
        },
        deletionDate: {
            type: Date,
        },

    },
    { timestamps: true, versionKey: false, collection: 'brands' }

);

brandSchema.pre('save', function (next) {

    if (this.phone) this.phone = this.phone.replace(/\D/g, '');

    if (!tenDigitRegex.test(this.phone))
        return next(new Error('Phone number must be exactly 10 digits'));

    if (this.email) this.email = this.email.toLowerCase();
    next();

});




brandSchema.index({ name: 1 });
brandSchema.index({ status: 1 });


brandSchema.plugin(softDeleteFilter);

export const Brand = mongoose.model('Brand', brandSchema);
