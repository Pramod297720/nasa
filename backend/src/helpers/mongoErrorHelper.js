import { HTTP409Error } from "../errors/httpErrors.js";
/**
 * Handles MongoDB duplicate key errors and throws a HTTP409Error with a custom message.
 * @param {Error} error - The error object from MongoDB/Mongoose
 * @param {Object} [fieldMessages] - Optional map of field names to custom messages
 */
export function handleDuplicateKeyError(error, fieldMessages = {}) {
    if (error && error.code === 11000) {
        const key = Object.keys(error.keyPattern || {})[0] || 'field';
        const message = fieldMessages[key] || `${key.charAt(0).toUpperCase() + key.slice(1)} already exists`;
        throw new HTTP409Error(message, error);
    }
}

