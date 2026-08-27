// src/errors/httpErrors.js
import BaseError from "./baseError.js";
import { HttpStatusCode } from "../utils/httpStatusCodes.js";

export class HTTP400Error extends BaseError {
    constructor(description = 'Bad request', code = 'BAD_REQUEST') {
        super('BadRequest', HttpStatusCode.BAD_REQUEST, true, description, null, code);
    }
}

export class HTTP401Error extends BaseError {
    constructor(description = 'Unauthorized', code = 'UNAUTHORIZED') {
        super('Unauthorized', HttpStatusCode.UNAUTHORIZED, true, description, null, code);
    }
}

export class HTTP403Error extends BaseError {
    constructor(description = 'Forbidden', code = 'FORBIDDEN') {
        super('Forbidden', HttpStatusCode.FORBIDDEN, true, description, null, code);
    }
}

export class HTTP404Error extends BaseError {
    constructor(description = 'Not found', code = 'NOT_FOUND') {
        super('NotFound', HttpStatusCode.NOT_FOUND, true, description, null, code);
    }
}

export class HTTP405Error extends BaseError {
    constructor(description = 'Method Not Allowed', code = 'METHOD_NOT_ALLOWED') {
        super('MethodNotAllowed', HttpStatusCode.METHOD_NOT_ALLOWED, true, description, null, code);
    }
}

export class HTTP406Error extends BaseError {
    constructor(description = 'Not Acceptable', code = 'NOT_ACCEPTABLE') {
        super('NotAcceptable', HttpStatusCode.NOT_ACCEPTABLE, true, description, null, code);
    }
}

export class HTTP408Error extends BaseError {
    constructor(description = 'Request Timeout', code = 'REQUEST_TIMEOUT') {
        super('RequestTimeout', HttpStatusCode.REQUEST_TIMEOUT, true, description, null, code);
    }
}

export class HTTP409Error extends BaseError {
    constructor(description = 'Conflict', data = null, code = 'CONFLICT') {
        super('Conflict', HttpStatusCode.CONFLICT, true, description, data, code);
    }
}

export class HTTP422Error extends BaseError {
    constructor(description = 'Unprocessable Entity', errors = [], code = 'UNPROCESSABLE_ENTITY') {
        super('UnprocessableEntity', HttpStatusCode.UNPROCESSABLE_ENTITY, true, description, null, code);
        this.errors = errors;
    }
}

export class HTTP429Error extends BaseError {
    constructor(description = 'Too Many Requests', data = null, code = 'TOO_MANY_REQUESTS') {
        super('TooManyRequests', HttpStatusCode.TOO_MANY_REQUESTS, true, description, data, code);
    }
}

export class HTTP500Error extends BaseError {
    constructor(description = 'Internal Server Error', code = 'INTERNAL_SERVER_ERROR') {
        super('InternalServerError', HttpStatusCode.INTERNAL_SERVER, true, description, null, code);
    }
}

export class HTTP502Error extends BaseError {
    constructor(description = 'Bad Gateway', code = 'BAD_GATEWAY') {
        super('BadGateway', HttpStatusCode.BAD_GATEWAY, true, description, null, code);
    }
}

export class HTTP503Error extends BaseError {
    constructor(description = 'Service Unavailable', code = 'SERVICE_UNAVAILABLE') {
        super('ServiceUnavailable', HttpStatusCode.SERVICE_UNAVAILABLE, true, description, null, code);
    }
}
