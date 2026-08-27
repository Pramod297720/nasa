// services/userActivityLog.js

import { UserActivityLog } from '../model/userActivityLog.js';


export const createUserActivityLog = async (logData) => {
    try {
        if (!logData.user) throw new Error('User ID is required for logging');
        if (!logData.endpoint) throw new Error('Endpoint is required for logging');
        if (!logData.method) throw new Error('HTTP method is required for logging');

        const log = await UserActivityLog.create(logData);
        return log;
    } catch (err) {
        console.error('Failed to create user activity log:', err);
    }
};


export const getUserActivityLogs = async (filter = {}, options = {}) => {
    try {
        const { page = 1, limit = 20, sortBy = 'createdAt', order = 'desc' } = options;
        const skip = (page - 1) * limit;
        const sortOrder = order === 'asc' ? 1 : -1;
        const logs = await UserActivityLog.find(filter)
            .sort({ [sortBy]: sortOrder })
            .skip(skip)
            .limit(limit)
            .populate('user', 'id name email')
            .exec();
        const totalRecords = await UserActivityLog.countDocuments(filter);
        return { logs, pagination: { page, limit, totalRecords } };
    } catch (err) {
        console.error('Failed to retrieve user activity logs:', err);
        throw err;
    }
};