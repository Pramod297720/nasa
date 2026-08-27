// models/group.js
import mongoose from "mongoose";

const groupSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    permissions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Permission" }],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
});

export const Group = mongoose.model("Group", groupSchema);
