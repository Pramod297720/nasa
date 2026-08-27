import { ObjectId } from "mongodb";

export const mapIds = (obj) => {
    if (!obj) return obj;

    // Convert Mongoose Documents to plain object
    if (obj && typeof obj.toObject === "function") {
        try {
            obj = obj.toObject({ virtuals: true });
        } catch (e) {
            // ignore and continue with original object
        }
    }

    if (Array.isArray(obj)) return obj.map(mapIds);

    if (obj instanceof Date) return obj; // preserve Dates

    if (Buffer.isBuffer(obj)) return obj; // preserve Buffers

    // Handle MongoDB ObjectId
    if (obj instanceof ObjectId) return obj.toString();

    if (typeof obj === "object" && obj !== null) {
        const newObj = {};
        for (const key of Object.keys(obj)) {
            const val = obj[key];

            if (key === "_id") {
                newObj.id = val?.toString?.() ?? val;
            } else if (val instanceof Date || Buffer.isBuffer(val) || val instanceof ObjectId) {
                newObj[key] = val instanceof ObjectId ? val.toString() : val;
            } else if (Array.isArray(val) || (val && typeof val === "object")) {
                newObj[key] = mapIds(val);
            } else {
                newObj[key] = val;
            }
        }
        return newObj;
    }

    return obj;
};
