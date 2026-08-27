import express from "express";
import {
    createBanner, getAllBanners,
    getBannerById,
    updateBanner,
    deleteBanner,
    incrementClickCount,
    incrementViewCount
} from "../controllers/banner.controller.js";

import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();



router.post("/", isAuth, createBanner);

router.get("/", getAllBanners);

router.get("/:id", getBannerById);

router.patch("/:id", isAuth, updateBanner);

router.delete("/:id", isAuth, deleteBanner);

router.patch(
    "/:id/click",
    incrementClickCount
);

router.patch(
    "/:id/view",
    incrementViewCount
);
export default router;