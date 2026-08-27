import { MasterContent } from "../model/masterContent.js";
import { HTTP422Error, HTTP404Error, HTTP403Error } from "../errors/httpErrors.js";
import asyncHandler from "express-async-handler";
import { copyFileInCloudinary, deleteFileFromCloudinary } from "../services/cloudinary.js";
import { MASTER_CONTENT_KEYS, MASTER_CONTENT_RULES } from "../utils/constants.js";
import { mapIds } from "../utils/mapIds.js";

// Get all available master content keys with their rules
export const getMasterContentKeys = asyncHandler(async (req, res) => {
    const keysWithRules = MASTER_CONTENT_KEYS.map(key => ({
        key,
        ...MASTER_CONTENT_RULES[key]
    }));

    res.status(200).json({
        success: true,
        message: 'Master content keys with rules fetched successfully',
        data: mapIds({
            keys: MASTER_CONTENT_KEYS,
            rules: MASTER_CONTENT_RULES,
            keysWithRules
        })
    });
});

// Get all master content
export const getAllMasterContent = asyncHandler(async (req, res) => {
    const {
        page = 1,
        size = 10,
        key,
        type,
        isActive
    } = req.query;

    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedSize = Math.max(parseInt(size, 10) || 10, 1);

    const filter = {};

    if (key) {
        filter.key = key;
    }

    if (type) {
        filter.type = type;
    }

    // Only add isActive filter if explicitly provided
    if (isActive !== undefined && isActive !== '' && isActive !== 'all') {
        filter.isActive = isActive === 'true';
    }

    console.log('Filter being applied:', filter); // Debug log

    const masterContents = await MasterContent.find(filter)
        .sort({ createdAt: -1 }) // Default sort by createdAt desc
        .skip((parsedPage - 1) * parsedSize)
        .limit(parsedSize);

    const totalRecords = await MasterContent.countDocuments(filter);

    // Remove this debug log in production
    // const allRecords = await MasterContent.find();
    // console.log(allRecords);

    res.status(200).json({
        success: true,
        message: 'Master content fetched successfully',
        data: mapIds(masterContents),
        pagination: {
            totalRecords,
            page: parsedPage,
            size: parsedSize,
            totalPages: Math.ceil(totalRecords / parsedSize),
        },
    });
});

// Get master content by key
export const getMasterContentByKey = asyncHandler(async (req, res) => {
    const { key } = req.params;

    const masterContent = await MasterContent.findOne({ key });

    if (!masterContent) {
        throw new HTTP404Error('Master content not found');
    }

    res.status(200).json({
        success: true,
        message: 'Master content fetched successfully',
        data: mapIds(masterContent)
    });
});

// Get master content by ID
export const getMasterContentById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const masterContent = await MasterContent.findById(id);

    if (!masterContent) {
        throw new HTTP404Error('Master content not found');
    }

    res.status(200).json({
        success: true,
        message: 'Master content fetched successfully',
        data: mapIds(masterContent)
    });
});

// Create master content
export const createMasterContent = asyncHandler(async (req, res, next) => {
    const { key, type, value, description, isActive, files } = req.body;

    // Validate required fields
    if (!key || !type) {
        throw new HTTP422Error('Key and type are required');
    }

    // Validate key exists in rules
    if (!MASTER_CONTENT_RULES[key]) {
        throw new HTTP422Error(`Invalid key: ${key}. Valid keys are: ${MASTER_CONTENT_KEYS.join(', ')}`);
    }

    // Validate type matches the rule for the key
    const rule = MASTER_CONTENT_RULES[key];
    if (type !== rule.type) {
        throw new HTTP422Error(`Invalid type for key '${key}'. Expected '${rule.type}', got '${type}'`);
    }

    // Check if key already exists
    const existingContent = await MasterContent.findOne({ key });
    if (existingContent) {
        throw new HTTP422Error('Master content with this key already exists');
    }

    let processedFiles = [];

    try {
        // Handle file uploads for file/image/document types
        if (["file", "image", "document"].includes(type)) {
            if (Array.isArray(files)) {
                for (const file of files) {
                    if (file && file.url && file.publicId) {
                        const copyResult = await copyFileInCloudinary({
                            fileUrl: file.url,
                            publicId: file.publicId,
                            resourceType: file.resourceType || 'raw',
                            targetFolderPath: 'mastercontent',
                        });
                        processedFiles.push({
                            url: copyResult.fileUrl,
                            publicId: copyResult.publicId,
                            resourceType: copyResult.resourceType || 'raw',
                        });
                    }
                }
            }
        }

        // Create master content
        const masterContentData = {
            key,
            type,
            description,
            isActive: isActive !== undefined ? isActive : true,
            ...(["file", "image", "document"].includes(type) ? { files: processedFiles } : { value })
        };

        const newMasterContent = await MasterContent.create(masterContentData);

        res.status(201).json({
            success: true,
            message: 'Master content created successfully',
            data: mapIds(newMasterContent)
        });
    } catch (error) {
        // Cleanup uploaded files if master content creation fails
        for (const file of processedFiles) {
            if (file.publicId) {
                await deleteFileFromCloudinary(file.publicId, file.resourceType);
            }
        }
        next(error);
    }
});

// Update master content
export const updateMasterContent = asyncHandler(async (req, res, next) => {
    const { id } = req.params;
    const { key, type, value, description, isActive, files } = req.body;

    const existingContent = await MasterContent.findById(id);
    if (!existingContent) {
        throw new HTTP404Error('Master content not found');
    }

    // Validate key if being changed
    if (key && key !== existingContent.key) {
        if (!MASTER_CONTENT_RULES[key]) {
            throw new HTTP422Error(`Invalid key: ${key}. Valid keys are: ${MASTER_CONTENT_KEYS.join(', ')}`);
        }

        const duplicateKey = await MasterContent.findOne({ key });
        if (duplicateKey) {
            throw new HTTP422Error('Master content with this key already exists');
        }
    }

    // Validate type matches the rule for the key (if key or type is being changed)
    const targetKey = key || existingContent.key;
    const targetType = type || existingContent.type;

    if (MASTER_CONTENT_RULES[targetKey] && targetType !== MASTER_CONTENT_RULES[targetKey].type) {
        throw new HTTP422Error(`Invalid type for key '${targetKey}'. Expected '${MASTER_CONTENT_RULES[targetKey].type}', got '${targetType}'`);
    }

    let processedFiles = [];
    let oldFiles = existingContent.files || [];

    try {
        // Handle file updates for file/image/document types
        if (["file", "image", "document"].includes(type || existingContent.type)) {
            // Delete old files if not present in new files
            if (Array.isArray(files)) {
                for (const oldFile of oldFiles) {
                    if (!files.some(f => f.publicId === oldFile.publicId)) {
                        await deleteFileFromCloudinary(oldFile.publicId, oldFile.resourceType);
                    }
                }
                for (const file of files) {
                    if (file && file.url && file.publicId && !oldFiles.some(f => f.publicId === file.publicId)) {
                        const copyResult = await copyFileInCloudinary({
                            fileUrl: file.url,
                            publicId: file.publicId,
                            resourceType: file.resourceType || 'raw',
                            targetFolderPath: 'mastercontent',
                        });
                        processedFiles.push({
                            url: copyResult.fileUrl,
                            publicId: copyResult.publicId,
                            resourceType: copyResult.resourceType || 'raw',
                        });
                    } else if (file && file.publicId) {
                        // Already exists, keep as is
                        processedFiles.push(file);
                    }
                }
            }
        }

        // Prepare update data
        const updateData = {
            ...(key && { key }),
            ...(type && { type }),
            ...(description !== undefined && { description }),
            ...(isActive !== undefined && { isActive }),
        };

        // Update value or files based on type
        const contentType = type || existingContent.type;
        if (["file", "image", "document"].includes(contentType)) {
            // Set files to processedFiles (can be empty if files should be deleted)
            updateData.files = processedFiles;
            // Clear value for file types
            updateData.value = null;
        } else {
            if (value !== undefined) {
                updateData.value = value;
            }
            // Clear files for non-file types
            updateData.files = undefined;
        }

        const updatedContent = await MasterContent.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        );

        res.status(200).json({
            success: true,
            message: 'Master content updated successfully',
            data: mapIds(updatedContent)
        });
    } catch (error) {
        // Cleanup new files if update fails
        for (const file of processedFiles) {
            if (!oldFiles.some(f => f.publicId === file.publicId)) {
                await deleteFileFromCloudinary(file.publicId, file.resourceType);
            }
        }
        next(error);
    }
});

// Delete master content
export const deleteMasterContent = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const masterContent = await MasterContent.findById(id);
    if (!masterContent) {
        throw new HTTP404Error('Master content not found');
    }

    // Delete associated files from Cloudinary if exist
    if (Array.isArray(masterContent.files)) {
        for (const file of masterContent.files) {
            if (file.publicId) {
                await deleteFileFromCloudinary(file.publicId, file.resourceType);
            }
        }
    }

    await MasterContent.findByIdAndDelete(id);

    res.status(200).json({
        success: true,
        message: 'Master content deleted successfully',
        data: mapIds({ id })
    });
});
