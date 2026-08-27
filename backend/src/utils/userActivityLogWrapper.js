// utils/userActivityWrapper.js
import { createUserActivityLog } from '../services/userActivityLog.js';
// Helper to extract basic request info
function extractRequestInfo(req) {
    return {
        user: req.userId,
        endpoint: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
    };
}
function toPlainObject(obj) {
    if (!obj) return obj;
    if (typeof obj.toObject === 'function') {
        return obj.toObject();
    }
    if (typeof obj.toJSON === 'function') {
        return obj.toJSON();
    }
    if (Array.isArray(obj)) {
        return obj.map(toPlainObject);
    }
    if (typeof obj === 'object' && obj !== null) {
        const plain = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                plain[key] = toPlainObject(obj[key]);
            }
        }
        return plain;
    }
    return obj;
}

const safeCompare = (a, b) => {
    try {
        return JSON.stringify(a) !== JSON.stringify(b);
    } catch {
        return true; // treat as changed, but don’t block
    }
};

function getDiff(oldData, newData) {
    // Convert to plain objects to avoid circular references
    const plainOld = toPlainObject(oldData);
    const plainNew = toPlainObject(newData);

    const diffOld = {};
    const diffNew = {};

    for (const key of Object.keys(plainOld)) {
        if (safeCompare(plainOld[key], plainNew[key])) {
            diffOld[key] = plainOld[key];
            diffNew[key] = plainNew[key];
        }
    }

    return { oldData: diffOld, newData: diffNew };
}

/**
 * @param {Function} controllerFn - original controller function.
 * @param {Object} options - Optional: { tags: [], getOldData: async function(req) }
 */
export function userActivityWrapper(controllerFn, options = {}) {
    const { tags = [], getOldData } = options;

    return async (req, res, next) => {
        const requestInfo = extractRequestInfo(req);
        let oldData;

        try {
            // Fetch old data if provided
            if (getOldData) {
                oldData = await getOldData(req);
            }

            // Execute the actual controller function
            const result = await controllerFn(req, res);

            // Calculate diff if both oldData and newData exist
            let diffOld = oldData;
            let diffNew = result;
            if (oldData && result) {
                const diff = getDiff(oldData, result);
                diffOld = diff.oldData;
                diffNew = diff.newData;
            }

            // Log success
            await createUserActivityLog({
                ...requestInfo,
                requestData: req.body || req.query,
                oldData: diffOld,
                newData: diffNew,
                success: true,
                statusCode: res.statusCode || 200,
                tags
            });

            return result;
        } catch (err) {
            // Log failure
            await createUserActivityLog({
                ...requestInfo,
                requestData: req.body || req.query,
                oldData,
                success: false,
                statusCode: err.status || 500,
                error: { message: err.message, stack: err.stack, name: err.name },
                tags
            });

            next(err); // pass error to Express error middleware
        }
    };
}

