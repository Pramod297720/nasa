import mongoose from "mongoose";

const NcmBranchSchema = new mongoose.Schema(
  {
    branchName: { type: String, required: true, trim: true },
    branchCode: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },

    province: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Province",
      required: true,
      index: true,
    },

    district: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "District",
      required: true,
      index: true,
    },

    municipality: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Municipality",
      required: true,
      index: true,
    },

    region: { type: String, trim: true }, // (optional) keep raw region text too
    phone: { type: String, trim: true },

    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },

    branchAddress: { type: String, trim: true },

    // From JSON: "areas_covered"
    areasCovered: [{ type: String, trim: true }],
  },
  { timestamps: true },
);

NcmBranchSchema.index({ municipality: 1, areasCovered: 1 });

export default mongoose.model("NcmBranch", NcmBranchSchema);
