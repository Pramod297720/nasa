import express from "express";
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import { isAuth } from "../middleware/isAuth.js";
import { User } from "../model/user.js";

import {
  // provinces
  getAllProvinces,
  getProvinceById,

  // districts
  getDistrictsByProvince,
  getDistrictById,

  // municipalities
  getMunicipalitiesByDistrict,
  getMunicipalityById,
  getMunicipalityAreas,
} from "../controllers/address.controller.js";


const router = express.Router();

/** Sets one default address atomically for the authenticated customer. */
router.post("/set-default", isAuth, asyncHandler(async (req, res) => {
  const { addressId } = req.body;
  if (!mongoose.Types.ObjectId.isValid(addressId)) {
    return res.status(400).json({ success: false, message: "A valid addressId is required." });
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const user = await User.exists({ _id: req.userId, "addresses._id": addressId }).session(session);
      if (!user) {
        const error = new Error("Address not found.");
        error.statusCode = 404;
        throw error;
      }
      await User.updateOne(
        { _id: req.userId },
        { $set: { "addresses.$[].isDefault": false } },
        { session },
      );
      await User.updateOne(
        { _id: req.userId },
        { $set: { "addresses.$[selected].isDefault": true } },
        { session, arrayFilters: [{ "selected._id": new mongoose.Types.ObjectId(addressId) }] },
      );
    });
    return res.status(200).json({ success: true, message: "Default address updated." });
  } finally {
    await session.endSession();
  }
}));

/* ===========================
   PROVINCES
=========================== */
router.get("/provinces", asyncHandler(getAllProvinces));
router.get("/provinces/:provinceId", asyncHandler(getProvinceById));

/* ===========================
   DISTRICTS (UNDER PROVINCE)
=========================== */
router.get(
  "/provinces/:provinceId/districts",
  asyncHandler(getDistrictsByProvince),
);

router.get(
  "/provinces/:provinceId/districts/:districtId",
  asyncHandler(getDistrictById),
);

/* ===========================
   MUNICIPALITIES (UNDER DISTRICT)
=========================== */
router.get(
  "/provinces/:provinceId/districts/:districtId/municipalities",
  asyncHandler(getMunicipalitiesByDistrict),
);

router.get(
  "/provinces/:provinceId/districts/:districtId/municipalities/:municipalityId",
  asyncHandler(getMunicipalityById),
);

router.get(
  "/provinces/:provinceId/districts/:districtId/municipalities/:municipalityId/areas",
  asyncHandler(getMunicipalityAreas),
);

export default router;
