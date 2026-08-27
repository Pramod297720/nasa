import express from "express";

import { isAuth } from '../middleware/isAuth.js';
import {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
    restoreProduct,
    getProductBySlug
} from "../controllers/product.js";

const router = express.Router();

router.get('/', getProducts);
router.get('/:id', getProductById);

router.get('/slug/:slug', getProductBySlug);
router.post('/', isAuth, createProduct);
router.put('/:id', isAuth, updateProduct);
router.delete('/:id', isAuth, deleteProduct);
router.patch('/restore/:id', isAuth, restoreProduct);

export default router;