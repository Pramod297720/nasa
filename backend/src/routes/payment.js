import express from 'express';
import { requireAuth } from "../middleware/authorization.js";
import {
    createPaymentService,
    validatePayment,
    getTransactionDetails
} from '../services/payment.js';

const router = express.Router();



router.get('/create', requireAuth, createPaymentService);
router.get('/validate', requireAuth, validatePayment);
router.get('/txndetails', requireAuth, getTransactionDetails);

export default router;
