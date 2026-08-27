
import { z } from 'zod';

const uomZ = z.object({
    code: z.string().trim().toUpperCase().min(1, 'Code is required'),

    name: z.string().trim().min(1, 'Name is required'),

    symbol: z.string().trim().min(1, 'Symbol is required'),

    uomType: z.enum(['weight', 'volume', 'count', 'bundle']),

    status: z.enum(['active', 'inactive']).default('active'),
});

export { uomZ };
