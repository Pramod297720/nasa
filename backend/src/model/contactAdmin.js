import mongoose from "mongoose";

export const SUPPORT_CATEGORIES = [
  "order_issue", "payment_issue", "delivery", "account",
  "product_inquiry", "technical_problem", "other",
];
export const SUPPORT_STATUSES = ["open", "in_progress", "waiting_for_customer", "resolved", "closed"];

const attachmentSchema = new mongoose.Schema({
  url: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  mimeType: { type: String, trim: true },
}, { _id: false });

const messageSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  authorRole: { type: String, enum: ["customer", "admin"], required: true },
  body: { type: String, required: true, trim: true, maxlength: 4000 },
  attachments: { type: [attachmentSchema], default: [] },
  internal: { type: Boolean, default: false },
}, { timestamps: { createdAt: true, updatedAt: false } });

const contactAdminSchema = new mongoose.Schema({
  ticketNumber: { type: String, required: true, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  customerSnapshot: {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
  },
  subject: { type: String, required: true, trim: true, maxlength: 180 },
  category: { type: String, enum: SUPPORT_CATEGORIES, required: true, index: true },
  status: { type: String, enum: SUPPORT_STATUSES, default: "open", index: true },
  // Priority is deliberately internal; customers never submit or receive it.
  priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal", select: false },
  messages: { type: [messageSchema], default: [] },
  adminReplyCount: { type: Number, default: 0 },
  assignedAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  closedAt: { type: Date, default: null },
  resolvedAt: { type: Date, default: null },
  lastMessageAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });

contactAdminSchema.index({ customer: 1, updatedAt: -1 });
contactAdminSchema.index({ status: 1, lastMessageAt: -1 });

contactAdminSchema.pre("validate", async function generateTicketNumber() {
  if (!this.ticketNumber) {
    this.ticketNumber = `SUP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }
});

export const ContactAdmin = mongoose.model("ContactAdmin", contactAdminSchema);
