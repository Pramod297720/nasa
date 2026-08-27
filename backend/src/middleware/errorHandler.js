import APIError from '../errors/apiError.js';
import BaseError from '../errors/baseError.js';
import dotenv from 'dotenv';
dotenv.config();


export const errorHandler = (err, req, res, next) => {
    const isDev = process.env.NODE_ENV === 'development';

    if (isDev) {
        console.error('🛑 Error Timestamp:', new Date().toISOString());
        console.error('🛑 Error stack:', err.stack || err);
    } else {
        console.error('🛑 Error Timestamp:', new Date().toISOString());
        console.error('🛑 Error:', err.message || err);
    }
    console.log(err);

    // Default error response values
    let statusCode = err.httpCode || 500;
    let name = err.name || 'APIError';
    let message = err.message || 'Something went wrong';
    let errors = [];
    let code = err.code || null; // ✅ Add code here

    // Handle known operational errors
    if (err instanceof BaseError) {
        statusCode = err.httpCode;
        name = err.name;
        message = err.message;
        code = err.code || null; // ✅ Extract code if available
        errors = Array.isArray(err.errors) ? err.errors : [];
    } else {
        // Unknown errors: respond with generic internal error message
        const internalError = new APIError(
            'InternalServerError',
            500,
            false,
            'An unexpected error occurred'
        );
        statusCode = internalError.httpCode;
        name = internalError.name;
        message = internalError.message;
        code = internalError.code || 'INTERNAL_SERVER_ERROR'; // fallback code
    }

    res.status(statusCode).json({
        success: false,
        error: {
            name,
            message,
            code, // ✅ Include it in response
            statusCode,
            errors,
            timestamp: new Date().toISOString(),
            path: req.originalUrl,
        },
    });
};

