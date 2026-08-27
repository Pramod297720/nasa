import express from "express";
import asyncHandler from 'express-async-handler';

import { Permission } from "../model/permissions.js";

const router = express.Router();

const getPermissions = asyncHandler(async (req, res) => {
    const permissions = await Permission.find().sort({ code: 1 });
    res.json({ success: true, data: permissions });
});

router.get('/', getPermissions);

export default router;