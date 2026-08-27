import mongoose from "mongoose";
const permissionSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    description: { type: String },
});

export const Permission = mongoose.model("Permission", permissionSchema);
