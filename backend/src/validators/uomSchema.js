
import { z } from 'zod';

const uomBaseSchema = {
    code: z.string().min(1, 'Code is required'),
    name: z.string().min(1, 'Name is required'),
    symbol: z.string().min(1, 'Symbol is required'),
    uomType: z.string().min(1, 'UOM type is required'),
    status: z.enum(['active', 'inactive']).optional()
};

// Full validation for creation
const createUomSchema = z.object(uomBaseSchema);

// Partial validation for update
const updateUomSchema = z.object({
    code: z.string().optional(),
    name: z.string().optional(),
    symbol: z.string().optional(),
    uomType: z.string().optional(),
    status: z.enum(['active', 'inactive']).optional()
});

export { createUomSchema, updateUomSchema };
