import express from "express";
import { createStockAdjustment, getStockAdjustments, getStockAdjustmentById } from "../controllers/stockAdjustment.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.post("/", isAuth, createStockAdjustment);
router.get("/", isAuth, getStockAdjustments);
router.get("/:id", isAuth, getStockAdjustmentById);

export default router;
