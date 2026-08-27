import express from "express";
import { isAuth } from "../middleware/isAuth.js";
import { requireAdmin } from "../middleware/authorization.js";
import {
    getVendorPayables,
    getVendorPayableById,
    getVendorPayablesByVendor,
    getVendorPayablesByOrder,
    settleVendorPayable
} from "../controllers/vendorPayable.js";

const router = express.Router();

// Base routes
router.get("/", isAuth, requireAdmin, getVendorPayables);
router.post("/:payableId/settle", isAuth, requireAdmin, settleVendorPayable);
router.get("/:payableId", isAuth, requireAdmin, getVendorPayableById);

// Specialized routes
router.get("/vendor/:vendorId", isAuth, requireAdmin, getVendorPayablesByVendor);
router.get("/order/:orderId", isAuth, requireAdmin, getVendorPayablesByOrder);

export default router;
