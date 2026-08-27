import express from "express";
import { isAuth } from "../middleware/isAuth.js";
import { getWishlist, checkProductInWishlist, addToWishlist, syncWishlist, removeFromWishlist, clearWishlist } from "../controllers/wishlist.js";

const router = express.Router();

router.get("/", isAuth, getWishlist);
router.get("/check/:productId", isAuth, checkProductInWishlist);
router.post("/", isAuth, addToWishlist);
router.post("/sync", isAuth, syncWishlist);
router.delete("/:productId", isAuth, removeFromWishlist);
router.delete("/clear/all", isAuth, clearWishlist);

export default router;
