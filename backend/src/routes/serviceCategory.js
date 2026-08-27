import express from "express";
import { getServiceCategories, getServiceCategoryById, getServiceSubcategoriesByCategoryId, createServiceCategory, updateServiceCategory, deleteServiceCategory, restoreServiceCategory } from "../controllers/serviceCategory.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.get("/", getServiceCategories);
router.get("/:id", getServiceCategoryById);
router.get("/:id/service-subcategories", getServiceSubcategoriesByCategoryId);
router.post("/", isAuth, createServiceCategory);
router.put("/:id", isAuth, updateServiceCategory);
router.delete("/:id", isAuth, deleteServiceCategory);
router.patch("/restore/:id", isAuth, restoreServiceCategory);

export default router;
