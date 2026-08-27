
import express from "express";

import { isAuth } from "../middleware/isAuth.js";
import {
    getCategories,
    getSubcategoriesByCategoriesId,
    getSubcategoriesByCategoryId,
    getCategoryById,
    createCategory,
    updateCategory,
    deleteCategory,
    restoreCategory
} from "../controllers/category.js";

const router = express.Router();

router.get('/', getCategories);
router.get('/subcategories', getSubcategoriesByCategoriesId);
router.get('/:id/subcategories', getSubcategoriesByCategoryId);
router.get('/:id', getCategoryById);
router.post('/', isAuth, createCategory);
router.put('/:id', isAuth, updateCategory);
router.delete('/:id', isAuth, deleteCategory);
router.patch('/restore/:id', isAuth, restoreCategory);

export default router;

