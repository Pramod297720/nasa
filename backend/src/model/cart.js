// models/Cart.js
import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        variant: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
            // Note: variant is a subdocument ID within Product.variants array
            // Cannot use ref for subdocuments, will be populated manually in controller
        },
        quantity: {
            type: Number,
            required: true,
            min: [1, "Quantity cannot be less than 1"],
            default: 1,
        },
        priceAtAddition: {
            type: Number,
            required: true, // snapshot of price when added
        },
    },
    { _id: false } // no need for separate id per item
);

const cartSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true, // each user has one active cart
        },
        items: [cartItemSchema],
        totalAmount: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }
);

// auto-calc total amount
cartSchema.pre("save", function (next) {
    this.totalAmount = this.items.reduce(
        (sum, item) => sum + item.quantity * item.priceAtAddition,
        0
    );
    next();
});

export const Cart = mongoose.model("Cart", cartSchema);
