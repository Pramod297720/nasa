import express from "express";
import { isAuth } from "../middleware/isAuth.js";
import { requireVendorOwnership } from "../middleware/authorization.js";
import {
    createVendor,
    getVendors,
    updateVendor,
    getVendorById,
    deleteVendor,
    restoreVendor,
    changeVendorStatus,
    changeVendorEmail
} from "../controllers/vendor.js";
import {
    followVendor,
    unfollowVendor,
    getVendorFollowers,
    checkIsFollowing
} from "../controllers/vendorFollow.js";

const router = express.Router();
router.post('/', isAuth, createVendor);
router.get('/', isAuth, getVendors);
router.put('/:id', isAuth, requireVendorOwnership, updateVendor);
router.get('/:id', getVendorById);
router.delete('/:id', isAuth, deleteVendor);
router.patch('/:id/restore', isAuth, restoreVendor);



router.patch('/:id/change-status', isAuth, changeVendorStatus);
router.patch('/:id/change-email', isAuth, changeVendorEmail);




// FOLLOW
router.post("/:id/follow", isAuth, followVendor);
router.delete("/:id/follow", isAuth, unfollowVendor);
router.get("/:id/followers", isAuth, getVendorFollowers);
router.get("/:id/follow/check", isAuth, checkIsFollowing);



export default router;
