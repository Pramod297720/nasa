// src/errors/baseError.js

export default class BaseError extends Error {
    constructor(name, httpCode, isOperational, description, data = null, code = null) {
        super(description);
        Object.setPrototypeOf(this, new.target.prototype);

        this.name = name;
        this.httpCode = httpCode;
        this.isOperational = isOperational;
        this.message = description;
        this.data = data;
        this.code = code;
        Error.captureStackTrace(this);
    }
}

