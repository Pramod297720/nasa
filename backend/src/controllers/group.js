
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";
import { Group } from "../model/group.js";
import { Permission } from "../model/permissions.js";
import { HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import { User } from "../model/user.js";
import { mapIds } from "../utils/mapIds.js";

export const getGroups = asyncHandler(async (req, res) => {
    const {
        page = 1,
        size = 10,
        searchTerm = '',
        sortField = 'name',
        sortOrder = 'asc',
        status
    } = req.query;

    const query = {};
    if (searchTerm) query.name = { $regex: searchTerm, $options: 'i' };
    if (status) query.status = status;

    const totalRecords = await Group.countDocuments(query);
    const groups = await Group.find(query)
        .populate('permissions')
        .sort({ [sortField]: sortOrder === 'asc' ? 1 : -1 })
        .skip((page - 1) * size)
        .limit(Number.parseInt(size));

    res.json({
        success: true,
        message: 'Groups retrieved successfully.',
        data: {
            groups: mapIds(groups),
            pagination: { page: Number.parseInt(page), size: Number.parseInt(size), totalRecords }
        }
    });
});

// ✅ 2. Get single group by ID
export const getGroup = asyncHandler(async (req, res) => {
    const group = await Group.findById(req.params.id).populate('permissions');
    if (!group) {
        throw new HTTP404Error('Group not found');
    }
    res.json({ success: true, data: mapIds(group) });
});

// ✅ 3. Create new group
export const createGroup = asyncHandler(async (req, res) => {
    const { name, permissions = [], status = 'active' } = req.body;

    const existing = await Group.findOne({ name });
    if (existing) {
        throw new HTTP422Error('Group name already exists');
    }
    // Query by code if permissions are strings, otherwise by id
    const isObjectId = permissions.length > 0 && mongoose.Types.ObjectId.isValid(permissions[0]);
    const validPermissions = isObjectId
        ? await Permission.find({ _id: { $in: permissions } })
        : await Permission.find({ code: { $in: permissions } });

    const group = await Group.create({
        name,
        permissions: validPermissions.map(p => p._id),
        status
    });

    res.status(201).json({ success: true, message: 'Group created successfully', data: mapIds(group) });
});

// ✅ 4. Update group
export const updateGroup = asyncHandler(async (req, res) => {
    const { name, permissions, status } = req.body;
    const group = await Group.findById(req.params.id);
    if (!group) {
        throw new HTTP404Error('Group not found');
    }

    if (name) group.name = name;
    if (permissions) {
        // Query by code if permissions are strings, otherwise by id
        const isObjectId = permissions.length > 0 && mongoose.Types.ObjectId.isValid(permissions[0]);
        const validPermissions = isObjectId
            ? await Permission.find({ _id: { $in: permissions } })
            : await Permission.find({ code: { $in: permissions } });
        group.permissions = validPermissions.map(p => p._id);
    }
    if (status) group.status = status;

    await group.save();
    res.json({ success: true, message: 'Group updated successfully', data: mapIds(group) });
});

// ✅ 5. Delete group

export const deleteGroup = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const type = req.query.type || 'soft';

    const group = await Group.findById(id);
    if (!group) {
        throw new HTTP404Error('Group not found');
    }

    if (type === 'hard') {
        await User.updateMany(
            { groups: group._id },
            { $pull: { groups: group._id } }
        );

        await group.deleteOne();

        return res.json({
            success: true,
            message: 'Group permanently deleted and removed from all users',
        });
    }

    group.status = 'inactive';
    await group.save();

    return res.json({
        success: true,
        message: 'Group soft deleted (status set to inactive)',
        data: mapIds(group),
    });
});
