import mongoose from "mongoose";
import {
    MASTER_CONTENT_KEYS,
    MASTER_CONTENT_TYPES,
    MASTER_CONTENT_RULES
} from '../utils/constants.js';

const masterContentSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            enum: MASTER_CONTENT_KEYS,
            required: true,
            unique: true,
        },

        type: {
            type: String,
            enum: MASTER_CONTENT_TYPES,
            required: true,
        },

        value: {
            type: mongoose.Schema.Types.Mixed,
            default: null,
        },

        files: [
            {
                url: String,
                publicId: String,
                resourceType: {
                    type: String,
                    default: function () {
                        // Only set default 'raw' if both url and publicId exist
                        return (this.url && this.publicId) ? "raw" : undefined;
                    },
                },
            }
        ],

        description: String,
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

// 🔹 Custom validation: validate based on MASTER_CONTENT_RULES
masterContentSchema.pre("validate", function (next) {
    const key = this.key;
    const type = this.type;

    // Check if key exists in rules
    if (key && !MASTER_CONTENT_RULES[key]) {
        return next(new Error(`Invalid key: ${key}. Key must be one of: ${MASTER_CONTENT_KEYS.join(', ')}`));
    }

    // If key exists, validate type matches the rule
    if (key && MASTER_CONTENT_RULES[key]) {
        const rule = MASTER_CONTENT_RULES[key];

        // Validate type matches the rule
        if (type && type !== rule.type) {
            return next(new Error(`Invalid type for key '${key}'. Expected '${rule.type}', got '${type}'`));
        }

        // Validate content based on type
        if (["file", "image", "document"].includes(rule.type)) {
            if (!Array.isArray(this.files) || this.files.length === 0) {
                return next(new Error(`At least one file is required for type '${rule.type}' (key: ${key})`));
            }
            for (const f of this.files) {
                if (!f.url || !f.publicId) {
                    return next(new Error(`File URL and publicId are required for all files for type '${rule.type}' (key: ${key})`));
                }
            }
        } else {
            if (this.value === null || this.value === undefined) {
                return next(new Error(`Value is required for type '${rule.type}' (key: ${key})`));
            }
        }
    }

    next();
});

export const MasterContent = mongoose.model("MasterContent", masterContentSchema);
