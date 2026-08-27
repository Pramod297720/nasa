import express from 'express';

import { isAuth } from "../middleware/isAuth.js";
import {
    getReviewsByReviewableId,
    getReviewsByReviewableIdAndUserId,
    createReview,
    updateReview,
    addVendorReply,
    updateVendorReply,
    deleteReview,
    deleteVendorReply
} from '../controllers/review.js';

const router = express.Router();

router.get('/:type/:id', getReviewsByReviewableId);
router.get('/:type/:id/:userId', isAuth, getReviewsByReviewableIdAndUserId);
router.post('/', isAuth, createReview);
router.patch('/:id/edit', isAuth, updateReview);
router.patch('/:id/reply', isAuth, addVendorReply);
router.patch('/:id/reply/edit', isAuth, updateVendorReply);
router.delete('/:id', isAuth, deleteReview);
router.delete('/:id/reply', isAuth, deleteVendorReply);

export default router;