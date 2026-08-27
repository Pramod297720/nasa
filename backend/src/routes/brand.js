import express from "express";

import {
    getBrands,
    getBrandById,
    createBrand,
    updateBrand,
    deleteBrand,
    restoreBrand
} from "../controllers/brand.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.get('/', getBrands);
router.get('/:id', getBrandById);
router.post('/', isAuth, createBrand);
router.put('/:id', isAuth, updateBrand);
router.delete('/:id', isAuth, deleteBrand);
router.patch('/:id/restore', isAuth, restoreBrand);

export default router;