
import asyncHandler from "express-async-handler";
import { Brand } from "../model/brand.js";
import { Product } from "../model/product.js";


import { HTTP422Error, HTTP404Error } from "../errors/httpErrors.js";
import { createBrandSchema, updateBrandSchema } from "../validators/brandSchema.js";
import { copyFileInCloudinary, deleteFileFromCloudinary } from "../services/cloudinary.js";
import { mapIds } from "../utils/mapIds.js";


// Get all brands
export const getBrands = async (req, res, next) => {
    try {
        const {
            page = 1,
            size = 10,
            searchTerm,
            sortField = "name",
            sortOrder = "desc",
            status = "active",
            deleted = "false",
        } = req.query;

        const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
        const parsedSize = Math.max(parseInt(size, 10) || 10, 1);

        const filter = {};
        if (searchTerm) {
            filter.$or = [
                { name: { $regex: searchTerm, $options: "i" } },
                { email: { $regex: searchTerm, $options: "i" } },
            ]
        }

        if (status && status !== "all") {
            filter.status = status;
        }
        // Deleted filter
        if (deleted === "true") {
            // Show only deleted
            filter.markedForDeletion = true;
            filter.includeDeleted = true;
            filter.status = 'inactive';
        }

        const sort = {
            [sortField]: sortOrder === "asc" ? 1 : -1,
        };
        const brands = await Brand.find(filter)
            .sort(sort)
            .skip((parsedPage - 1) * parsedSize)
            .limit(parsedSize)
            .lean({ virtuals: true });

        const totalRecordsForCurrentFilter = await Brand.countDocuments(filter);
        const totalRecords = await Brand.countDocuments({
            status: { $in: ["active", "inactive"] }
        });
        const activeRecords = await Brand.countDocuments({ status: 'active' });

        const inactiveRecords = await Brand.countDocuments({ status: 'inactive' });

        return res.status(200).json({
            success: true,
            message: "Brands fetched successfully",
            data: mapIds(brands),
            pagination: {
                totalRecords,
                activeRecords,
                inactiveRecords,
                totalRecordsForCurrentFilter,
                page: parsedPage,
                size: parsedSize,
                totalPages: Math.ceil(totalRecords / parsedSize),
            },
        });
    } catch (error) {
        console.error("Error fetching brands:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch brands",
            error: error.message,
        });
    }
};

// Get brand by ID
export const getBrandById = asyncHandler(async (req, res) => {
    const brand = await Brand.findById(req.params.id);
    if (!brand) {
        throw new HTTP404Error('Brand not found');
    }
    res.status(200).json({
        success: true,
        message: "Brand fetched successfully",
        data: mapIds(brand)
    });
});

// Create brand
export const createBrand = asyncHandler(async (req, res, next) => {
    const parsed = createBrandSchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("Product creation validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message).join(', '));
    }
    const data = parsed.data;
    const {
        name, logo, status, phone, email, description
    } = data;


    let movedImage = null;
    try {
        if (logo) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: logo.url,
                publicId: logo.publicId, resourceType: logo.resourceType, targetFolderPath: `brands`,
            })

            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: logo.altText || name,
            };
        }

        const newBrand = new Brand({
            name: name,
            logo: movedImage,
            status: status || 'active',
            phone: phone,
            email: email,
            description: description || '',

        });
        await newBrand.save();
        res.status(201).json({ success: true, message: 'Brand created successfully.', data: mapIds(newBrand) });
    } catch (error) {
        console.error("Error creating brand:", error);
        if (movedImage) {
            await deleteFileFromCloudinary(
                movedImage.publicId,
                movedImage.resourceType || 'image');
        }
        next(error);
    }
});




export const updateBrand = asyncHandler(async (req, res, next) => {
    const parsed = updateBrandSchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("Brand update validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => `${e.message} at ${e.path.join('.')}`).join(', '));
    }
    const data = parsed.data;
    const { name, logo, status, email, phone, description } = data;
    const brand = await Brand.findById(req.params.id);
    if (!brand) {
        throw new HTTP404Error('Brand not found');
    }
    let movedImage = null;
    let oldLogo = null;
    try {
        if (logo && logo.publicId !== brand.logo?.publicId) {
            const copyResult = await copyFileInCloudinary({
                fileUrl: logo.url, publicId: logo.publicId, resourceType: logo.resourceType, targetFolderPath: `brands`,
            });
            oldLogo = brand.logo;
            movedImage = {
                url: copyResult.fileUrl,
                publicId: copyResult.publicId,
                resourceType: copyResult.resourceType || 'image',
                altText: logo.altText || name,
            }
        }
        const updatedBrand = await Brand.findByIdAndUpdate(req.params.id, {
            name: name,
            logo: movedImage || brand.logo,
            email: email || brand.email,
            phone: phone || brand.phone,
            description: description || brand.description,
            status: status || brand.status,
        }, { new: true, runValidators: true });
        if (!updatedBrand) {
            throw new HTTP404Error('Brand not found');
        }

        if (oldLogo?.publicId) {
            await deleteFileFromCloudinary(oldLogo.publicId, oldLogo.resourceType || 'image');
        }

        res.status(200).json({ success: true, message: 'Brand updated successfully.', data: mapIds(updatedBrand) });
    } catch (error) {
        console.error("Error updating brand image:", error);
        if (movedImage?.publicId) {
            await deleteFileFromCloudinary(movedImage.publicId, movedImage.resourceType || 'image');
        }
        next(error);
    }
}
);

// Soft delete brand (status to inactive)
export const deleteBrand = asyncHandler(async (req, res) => {
    const brandId = req.params.id;
    const type = req.query.type;

    const session = await Brand.startSession();
    session.startTransaction();
    try {
        if (type !== "hard") {
            const brand = await Brand.findById(brandId);
            if (!brand) {
                throw new HTTP404Error('Brand not found');
            }

            brand.status = 'inactive';
            await brand.save();
            res.status(200).json({ message: 'Brand soft-deleted (status set to inactive)', brand });
        } else {
            const brand = await Brand.findById(brandId).session(session);
            if (!brand) {
                throw new HTTP404Error('Brand not found');
            }
            brand.status = 'inactive';
            brand.markedForDeletion = true;
            brand.deletionDate = new Date();

            await Product.updateMany({ brand: brandId }, { $unset: { brand: "" } }, { session });
            await brand.save({ session });
            await session.commitTransaction();
            session.endSession();
            res.status(200).json({ message: 'Brand marked for deletion', brand });


        }
    } catch (error) {
        console.error("Error deleting brand:", error);
        if (session) {
            await session.abortTransaction();
            session.endSession();
        }
        next(error);
    }
});

export const restoreBrand = asyncHandler(async (req, res, next) => {
    const brandId = req.params.id;

    // Find brand even if soft-deleted
    const brand = await Brand.findOne({ _id: brandId, includeDeleted: true });

    if (!brand) {
        throw new HTTP404Error('Brand not found or not marked for deletion');
    }

    if (!brand.markedForDeletion) {
        return res.status(400).json({
            success: false,
            message: 'Brand is not marked for deletion'
        });
    }

    // Restore the brand
    brand.markedForDeletion = false;
    brand.deletionDate = null;
    brand.status = 'active';
    await brand.save();

    res.status(200).json({
        success: true,
        message: 'Brand restored successfully',
        brand,
    });
});
