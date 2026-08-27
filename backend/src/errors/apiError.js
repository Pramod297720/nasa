// src/errors/apiError.js
// This is a general catch-all error class for API errors. It extends the BaseError class and provides a default HTTP status code and message.

import BaseError from "./baseError.js";

export default class APIError extends BaseError {
    constructor(name, httpCode = HttpStatusCode.INTERNAL_SERVER, isOperational = true, description = 'Internal server error') {
        super(name, httpCode, isOperational, description);
    }
}

