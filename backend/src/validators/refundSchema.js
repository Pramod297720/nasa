import { z } from "zod";
import { objectIdValidator } from './common.js'; // your custom ObjectId validator

export const REFUND_ATTACHMENT_TYPES = [
    "Refund Proof",
    "Receipt",
    "Screenshot",
    "Other"
];

export const doRefundSchema = z.object({
    refundId: objectIdValidator,              // the Refund document _id
    refundTxnId: z.string().min(1, "Transaction ID is required"),  // admin must provide
    attachments: z.array(z.object({
        url: z.string().url("Invalid document URL").min(1, "Document URL is required"),
        publicId: z.string().min(1, "Document publicId is required"),
        resourceType: z.string().default("raw"),
        type: z.enum(REFUND_ATTACHMENT_TYPES, { errorMap: () => ({ message: "Invalid attachment type" }) }),
        createdAt: z.coerce.date().default(() => new Date()),
        altText: z.string().optional(),
    })).optional() // admin must upload at least 1 proof
});
