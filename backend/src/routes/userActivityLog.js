import express from "express";
import { isSuperAdmin } from "../helpers/isAdminCheckHelper.js";
import { isAuth } from "../middleware/isAuth.js";
import { getUserActivityLogs } from "../services/userActivityLog.js";
import { User } from "../model/user.js";

const router = express.Router();

router.get("/", isAuth, async (req, res, next) => {
    try {
        console.log("Query Params:", req.query);
        const requestingUser = await User.findById(req.userId);
        if (!requestingUser || !isSuperAdmin(requestingUser)) {
            return res.status(403).json({ success: false, message: "Access denied. Super admin only." });
        }
        const { user, tags, success, method, endpoint } = req.query;
        const { logs, pagination } = await getUserActivityLogs({
            ...(user && { user }),
            ...(tags && { tags: { $in: tags.split(",") } }),
            ...(success !== undefined && { success: success === "true" }),
            ...(method && { method }),
            ...(endpoint && {
                endpoint: {
                    $regex: `^${endpoint.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
                    $options: "i"
                }
            })
        }, {
            page: Number.parseInt(req.query.page) || 1,
            limit: Number.parseInt(req.query.limit) || 20,
            sortBy: req.query.sortBy || "createdAt",
            order: req.query.order || "desc"
        });
        res.json({ success: true, message: "User activity logs retrieved successfully.", data: { logs, pagination } });
    } catch (err) {
        next(err);
    }
});

export default router;
