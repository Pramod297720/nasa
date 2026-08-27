import express from "express";

import { isAuth } from "../middleware/isAuth.js";
import {
    getCart,
    getCartItemCount,
    addToCart,
    updateCartItem,
    clearCart,
    removeFromCart,
    getCartValidation
} from "../controllers/cart.js"
const router = express.Router();

router.get('/', isAuth, getCart);
router.get('/item-count', isAuth, getCartItemCount);
router.post('/', isAuth, addToCart);
router.patch('/', isAuth, updateCartItem);
router.delete('/clear/all', isAuth, clearCart);
router.delete('/:productId/:variantId', isAuth, removeFromCart);
router.delete('/:productId', isAuth, removeFromCart);
router.get('/validate', isAuth, getCartValidation);
export default router
