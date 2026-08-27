
import { Uom } from "../model/uom.js";
import { Product } from "../model/product.js";
import { HTTP422Error, HTTP404Error } from "../errors/httpErrors.js";
import { createUomSchema, updateUomSchema } from "../validators/uomSchema.js";
import asyncHandler from "express-async-handler";
import { mapIds } from "../utils/mapIds.js";
// Create a new UOM

export const createUom = asyncHandler(async (req, res, next) => {

    // use zod createUomSchema
    const parsed = createUomSchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("Uom creation validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message + ` at ${e.path.join('.')}`).join(', '));

    }
    const data = parsed.data;
    const {
        name, code, symbol, uomType, status,
    } = data;


    try {
        const newUom = new Uom({
            name: name,
            status: status || 'active',
            code: code,
            symbol: symbol,
            uomType: uomType,
        });
        await newUom.save();
        res.status(201).json({ success: true, message: 'Uom created successfully.', data: newUom });
    } catch (error) {
        console.error("Error creating uom:", error);
        next(error);
    }
});

// Get all active UOMs only
export const getAllUoms = asyncHandler(async (req, res, next) => {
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
                { code: { $regex: searchTerm, $options: "i" } },
                { symbol: { $regex: searchTerm, $options: "i" } },
            ];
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

        const uoms = await Uom.find(filter)
            .sort(sort)
            .skip((parsedPage - 1) * parsedSize)
            .limit(parsedSize)
            .lean({ virtuals: true });

        const totalRecordsForCurrentFilter = await Uom.countDocuments(filter);
        const totalRecords = await Uom.countDocuments({
            status: { $in: ["active", "inactive"] }
        });
        const activeRecords = await Uom.countDocuments({ status: 'active' });

        const inactiveRecords = await Uom.countDocuments({ status: 'inactive' });


        return res.status(200).json({
            success: true,
            message: "Uoms fetched successfully",
            data: mapIds(uoms),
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
        console.error("Error fetching uoms:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch uoms",
            error: error.message,
        });
    }
});

// Get UOM by ID (active or inactive)
export const getUomById = asyncHandler(async (req, res) => {
    const uomId = req.params.id;
    const uom = await Uom.findById(uomId);
    if (!uom) {
        throw new HTTP404Error('Uom not found');
    }
    res.status(200).json({ success: true, message: 'Uom fetched successfully.', data: mapIds(uom) });
});

// Update UOM by ID
export const updateUom = asyncHandler(async (req, res, next) => {
    const parsed = updateUomSchema.safeParse(req.body);
    if (!parsed.success) {
        console.error("Uom update validation failed:", parsed.error);
        throw new HTTP422Error(parsed.error.errors.map(e => e.message + ` at ${e.path.join('.')}`).join(', '));
    }
    const data = parsed.data;
    const { name, code, symbol, uomType, status } = data;
    const uom = await Uom.findById(req.params.id);
    if (!uom) {
        throw new HTTP404Error('Uom not found');
    }

    try {

        const updatedUom = await Uom.findByIdAndUpdate(req.params.id, {
            name: name || uom.name,
            code: code || uom.code,
            symbol: symbol || uom.symbol,
            uomType: uomType || uom.uomType,
            status: status || uom.status,
        }, { new: true, runValidators: true });
        if (!updatedUom) {
            throw new HTTP404Error('Uom not found');
        }



        res.status(200).json({ success: true, message: 'Uom updated successfully.', data: mapIds(updatedUom) });
    } catch (error) {
        console.error("Error updating uom image:", error);
        next(error);
    }
}
);


// Soft delete uom (status to inactive) / Hard-delete marks for deletion and unsets references
export const deleteUom = asyncHandler(async (req, res, next) => {
    const uomId = req.params.id;
    const type = req.query.type;

    // start mongoose session for hard-delete operations
    const session = await Uom.startSession();
    session.startTransaction();
    try {
        if (type !== "hard") {
            const uom = await Uom.findById(uomId);
            if (!uom) {
                throw new HTTP404Error('Uom not found');
            }
            uom.status = 'inactive';
            await uom.save();
            // commit the transaction (no session-scoped writes performed here but keep parity)
            await session.commitTransaction();
            session.endSession();
            res.status(200).json({ message: 'Uom soft-deleted (status set to inactive)', data: mapIds(uom), success: true });
        } else {
            // hard delete: mark for deletion and unset references on products
            const uom = await Uom.findById(uomId).session(session);
            if (!uom) {
                throw new HTTP404Error('Uom not found');
            }
            uom.status = 'inactive';
            uom.markedForDeletion = true;
            uom.deletionDate = new Date();

            await Product.updateMany({ uom: uomId }, { $unset: { uom: "" } }, { session });
            await uom.save({ session });
            await session.commitTransaction();
            session.endSession();
            res.status(200).json({ message: 'Uom marked for deletion', data: mapIds(uom), success: true });
        }
    } catch (error) {
        console.error("Error deleting uom:", error);
        if (session) {
            await session.abortTransaction();
            session.endSession();
        }
        next(error);
    }
});


// Restore UOM that was marked for deletion
export const restoreUom = asyncHandler(async (req, res, next) => {
    const uomId = req.params.id;

    // Find uom even if soft-deleted
    const uom = await Uom.findOne({ _id: uomId, includeDeleted: true });

    if (!uom) {
        throw new HTTP404Error('Uom not found or not marked for deletion');
    }

    if (!uom.markedForDeletion) {
        return res.status(400).json({
            success: false,
            message: 'Uom is not marked for deletion'
        });
    }

    // Restore the uom
    uom.markedForDeletion = false;
    uom.deletionDate = null;
    uom.status = 'active';
    await uom.save();

    res.status(200).json({
        success: true,
        message: 'Uom restored successfully',
        data: mapIds(uom),
    });
});