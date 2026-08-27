import express from "express";

import { isAuth } from "../middleware/isAuth.js"
import { getNotifications, markNotificationAsRead } from "../controllers/notification.js";

const router = express.Router();

router.get('/', isAuth, getNotifications);
router.patch('/:id/markread', isAuth, markNotificationAsRead);

export default router;