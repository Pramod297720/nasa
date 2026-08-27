import jwt from "jsonwebtoken";
import { HTTP401Error } from '../errors/httpErrors.js';
import dotenv from "dotenv";

dotenv.config();

export const isAuth = (req, res, next) => {
    const authHeader = req.get('Authorization');
    if (!authHeader) {
        throw new HTTP401Error('Not authenticated. Invalid access token.', 'INVALID_ACCESS_TOKEN');
    }
    const token = authHeader.split(' ')[1];
    let decodedToken;

    try {
        decodedToken = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        console.error('JWT verification error:', err);
        throw new HTTP401Error('Not authenticated. Invalid access token.', 'INVALID_ACCESS_TOKEN');
    }
    if (!decodedToken) {
        throw new HTTP401Error('Not authenticated. Invalid access token.', 'INVALID_ACCESS_TOKEN');
    }

    req.userId = decodedToken.userId;
    next();
};



