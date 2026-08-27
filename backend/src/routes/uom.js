import express from "express";
import { createUom, getAllUoms, getUomById, updateUom, deleteUom, restoreUom } from "../controllers/uom.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.post("/", isAuth, createUom);
router.get("/", getAllUoms);
router.get("/:id", getUomById);
router.put("/:id", isAuth, updateUom);
router.delete("/:id", isAuth, deleteUom);
router.patch("/:id/restore", isAuth, restoreUom);

export default router;
