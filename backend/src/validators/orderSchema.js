import { z } from 'zod';
import { addressSchema } from './addressSchema.js';
import {
    PAYMENT_STATUS_VALUES,
    LOGISTICS_STATUS_VALUES,
    CANCELLATION_STATUS_VALUES
} from '../utils/ORDER_STATUS.constants.js';

// Customer Payment Schema
const customerPaymentSchema = z.object({
    method: z.string().min(1, 'Payment method is required'),
    status: z.string().min(1, 'Payment status is required'),
    amount: z.number().min(0, 'Amount must be non-negative'),
    txnId: z.string().optional(),
    paidDate: z.coerce.date().optional(),
});

// Order Item Schema (status is now derived from paymentStatus and logisticsStatus)
const orderItemSchema = z.object({
    vendorOrderId: z.string().optional(), // Set automatically
    product: z.string().min(1, 'Product ID is required'),
    vendor: z.string().min(1, 'Vendor ID is required'),
    variant: z.string().optional(),
    quantity: z.number().int().min(1, 'Quantity must be at least 1'),
    priceAtPurchase: z.number().min(0, 'Price must be non-negative'),
    nameSnapshot: z.string().optional(),
    skuSnapshot: z.string().optional(),
    paymentStatus: z.enum(['pending', 'partially_paid', 'completed', 'failed', 'refunded', 'partially_refunded']).default('pending').optional(),
    logisticsStatus: z.string().optional(),
});


// orderId
const orderIdSchema = z.string()
    .regex(/^[a-z0-9]{8}$/, "Invalid Order ID ");

// New shippingAddress schema matching the model
const shippingAddressSchema = z.preprocess((value) => {
    const { provinceId, districtId, municipalityId, areaId, phone, ...address } = value || {};
    return {
        ...address,
        province: address.province || provinceId,
        district: address.district || districtId,
        municipality: address.municipality || municipalityId,
        area: address.area || areaId,
        // Back-compat: older clients / saved profile addresses may still send a
        // single `phone` field. Treat it as phone1 if phone1 wasn't provided.
        phone1: address.phone1 || phone,
    };
}, addressSchema.extend({
    // Contact is derived from the authenticated customer when omitted.
    fullName: z.string().trim().min(1, 'Full name is required').optional(),
    phone1: z.string().trim().regex(/^\d{10}$/, 'Phone must be a valid 10-digit number').optional(),
    phone2: z
        .string()
        .refine(
            (value) => value === "" || /^\d{10}$/.test(value),
            {
                message: "Phone must be a valid 10-digit number",
            }
        )
        .optional(),
}));

// Order Schema
const orderSchema = z.object({
    user: z.string().min(1, 'User ID is required'),
    orderId: orderIdSchema,
    vendorOrders: z.array(z.string()).optional(), // Array of VendorOrder ObjectIds
    customerPayments: z.array(customerPaymentSchema).optional(),
    status: z.string().min(1, 'Order status is required'),
    totalAmount: z.number().min(0, 'Total amount must be non-negative'),
    totalPaid: z.number().min(0).default(0).optional(),
    totalRefunded: z.number().min(0).default(0).optional(),
    shippingAddress: shippingAddressSchema,
    orderDate: z.coerce.date().optional(),
    deliveredAt: z.coerce.date().optional(),
});

const minimalOrderSchema = z.object({
    shippingAddress: shippingAddressSchema, // required
    payment: customerPaymentSchema.pick({ method: true }),      // required
    items: z.array(z.object({
        productId: z.string().min(1, "Product ID is required"),
        variantId: z.string().optional().nullable(),
        quantity: z.number().int().min(1, "Quantity must be at least 1"),
    })).optional(),
});

// Schema for updating an order item (status is derived from paymentStatus and logisticsStatus)
const orderItemUpdateSchema = z.object({
    orderId: orderIdSchema,
    orderItemId: z.string().min(1, 'Order item ID is required'),
    paymentStatus: z.enum(PAYMENT_STATUS_VALUES).optional(),
    logisticsStatus: z.enum(LOGISTICS_STATUS_VALUES).optional(),
    cancellation: z.object({
        requested: z.boolean().optional(),
        status: z.enum(CANCELLATION_STATUS_VALUES).optional(),
        reason: z.string().optional(),
    }).optional(),
}).refine(
    (data) => data.paymentStatus || data.logisticsStatus || data.cancellation,
    { message: 'At least one field to update is required (paymentStatus, logisticsStatus, or cancellation)' }
);

export { minimalOrderSchema, orderSchema, customerPaymentSchema, orderItemSchema, orderIdSchema, orderItemUpdateSchema, shippingAddressSchema };
