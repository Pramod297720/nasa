import mongoose from "mongoose";

const DistrictSchema = new mongoose.Schema(
  {
    code: {
      type: Number,
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    province: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Province",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

// prevent duplicate district codes inside same province
DistrictSchema.index({ province: 1, code: 1 }, { unique: true });

export default mongoose.model("District", DistrictSchema);
