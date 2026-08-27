// ratelimiter.js
import rateLimit from 'express-rate-limit';
import { HTTP429Error } from '../errors/httpErrors.js';

/**
 * Create a rate limiter for a given max requests per minute
 * @param {number} max - max requests allowed per minute
 * @param {string} message - optional custom error message
 * @param {function} keyFn - optional key generator (default uses IP)
 */
export const createLimiter = (max, message, keyFn) => {
    return rateLimit({
        windowMs: 1 * 60 * 1000, // 1 minute
        max,
        keyGenerator: keyFn || ((req) => req.ip),
        handler: (req, res) => {
            throw new HTTP429Error(message || 'Too many requests, slow down.');
        },
    });
};

// Level-based limiters
export const level1Limiter = createLimiter(1, 'Too many auth requests, try again later.');
export const level2Limiter = createLimiter(5, 'Too many updates, try again later.', (req) => req.user?._id || req.ip);
export const level3Limiter = createLimiter(20, 'Too many data fetch requests, slow down.');
export const level4Limiter = createLimiter(100, 'Too many search requests, slow down.');
export const level5Limiter = createLimiter(240, 'Too many requests for products, slow down.');

