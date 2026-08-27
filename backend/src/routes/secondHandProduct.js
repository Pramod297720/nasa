import express from "express";
import { getSecondHandProducts, getSecondHandProductById, createSecondHandProduct, updateSecondHandProduct, deleteSecondHandProduct, restoreSecondHandProduct } from "../controllers/secondHandProduct.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.get("/", getSecondHandProducts);
router.get("/:id", getSecondHandProductById);
router.post("/", isAuth, createSecondHandProduct);
router.put("/:id", isAuth, updateSecondHandProduct);
router.delete("/:id", isAuth, deleteSecondHandProduct);
router.patch("/restore/:id", isAuth, restoreSecondHandProduct);

export default router;
