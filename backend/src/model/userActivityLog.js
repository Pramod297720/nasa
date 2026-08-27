import mongoose from "mongoose";

const userActivityLogSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who performed the action
  endpoint: { type: String, required: true }, // API endpoint, e.g., /products/:id
  method: { type: String, required: true }, // HTTP method: GET, POST, PUT, DELETE
  timestamp: { type: Date, default: Date.now }, // when the action occurred
  success: { type: Boolean, default: true }, // whether it succeeded
  statusCode: { type: Number }, // HTTP status code
  requestData: { type: mongoose.Schema.Types.Mixed }, // body/query/params
  responseData: { type: mongoose.Schema.Types.Mixed }, // response sent
  oldData: { type: mongoose.Schema.Types.Mixed }, // previous state for updates
  newData: { type: mongoose.Schema.Types.Mixed }, // new state after updates
  error: { type: mongoose.Schema.Types.Mixed }, // store message, stack, name, etc.
  ip: { type: String }, // optional: source IP
  userAgent: { type: String }, // optional: browser/app info
  tags: [{ type: String }], // optional: categorize logs
  transactionId: { type: String }, // optional: track multi-step operations
}, { timestamps: true });

// Indexes for better performance
userActivityLogSchema.index({ timestamp: -1 });
userActivityLogSchema.index({ user: 1 });
userActivityLogSchema.index({ endpoint: 1, timestamp: -1 });
userActivityLogSchema.index({ transactionId: 1 });

export const UserActivityLog = mongoose.model('UserActivityLog', userActivityLogSchema);
