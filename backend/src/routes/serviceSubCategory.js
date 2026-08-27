import express from "express";
import { getServiceSubCategories, getSubCategoryById, createSubCategory, updateSubCategory, deleteSubCategory, restoreSubCategory } from "../controllers/serviceSubCategory.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.get("/", getServiceSubCategories);
router.get("/:id", getSubCategoryById);
router.post("/", isAuth, createSubCategory);
router.put("/:id", isAuth, updateSubCategory);
router.delete("/:id", isAuth, deleteSubCategory);
router.patch("/restore/:id", isAuth, restoreSubCategory);

export default router;
