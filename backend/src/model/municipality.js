import mongoose from "mongoose";

const MunicipalitySchema = new mongoose.Schema(
  {
    // ✅ unique id from dataset (municipality_id OR local_level_id)
    code: { type: Number, required: true, unique: true, index: true },

    name: { type: String, required: true, trim: true },
    nepaliName: { type: String, trim: true },

    type: { type: String, trim: true },

    district: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "District",
      required: true,
      index: true,
    }, 
    areas: [{ type: String, trim: true }],
    branch: [{ type: mongoose.Schema.Types.ObjectId, ref: "NcmBranch" }],

  },
  { timestamps: true },
);

export default mongoose.model("Municipality", MunicipalitySchema);
