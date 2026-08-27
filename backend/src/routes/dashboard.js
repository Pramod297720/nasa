
import express from "express";

import { isAuth } from "../middleware/isAuth.js";
import { getDashboardData } from "../controllers/dashboard.js";

const router = express.Router();

router.get('/', isAuth, getDashboardData);

export default router;

