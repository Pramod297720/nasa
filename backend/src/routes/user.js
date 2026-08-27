import express from "express";
import { isAuth } from "../middleware/isAuth.js";
import {
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  createVendorUser,
  createUserByAdmin,
  restoreUser,
  changeUserStatus,
} from "../controllers/user.js";
import { getFollowedVendors } from "../controllers/vendorFollow.js";

const router = express.Router();

router.get("/", isAuth, getUsers);
router.get("/:id", isAuth, getUserById);
router.put("/:id", isAuth, updateUser);
router.delete("/:id", isAuth, deleteUser);
router.post("/vendor", isAuth, createVendorUser);
router.post("/admin", isAuth, createUserByAdmin);
router.patch("/:id/restore", isAuth, restoreUser);
router.patch("/:id/change-status", isAuth, changeUserStatus);
router.get("/:id/following", isAuth, getFollowedVendors);

export default router;
