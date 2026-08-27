import mongoose from "mongoose";

/** The canonical persisted delivery address shape. Courier metadata remains order-only. */
export function createAddressSchema({ includeDefault = false, includeId = true } = {}) {
  const schema = new mongoose.Schema({
    province: { type: mongoose.Schema.Types.ObjectId, ref: "Province", required: true },
    district: { type: mongoose.Schema.Types.ObjectId, ref: "District", required: true },
    municipality: { type: mongoose.Schema.Types.ObjectId, ref: "Municipality", required: true },
    type: { type: String, trim: true, minlength: 1, maxlength: 40, required: true },
    fullName: { type: String, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, match: /^\d{10}$/ },
    landmark: { type: String, trim: true, maxlength: 200, required: true },
    area: { type: String, trim: true, maxlength: 120, required: true },
    postalCode: { type: String, trim: true, maxlength: 20 },
    ...(includeDefault ? { isDefault: { type: Boolean, default: false } } : {}),
  }, { _id: includeId });
  return schema;
}
