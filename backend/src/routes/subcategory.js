import express from "express";
import { getSubCategories, getSubCategoryById, createSubCategory, updateSubCategory, deleteSubCategory, restoreSubCategory } from "../controllers/subcategory.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.get("/", getSubCategories);
router.get("/:id", getSubCategoryById);
router.post("/", isAuth, createSubCategory);
router.put("/:id", isAuth, updateSubCategory);
router.delete("/:id", isAuth, deleteSubCategory);
router.patch("/:id/restore", isAuth, restoreSubCategory);

export default router;
