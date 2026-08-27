import mongoose from "mongoose";
import {
  ContactAdmin,
  SUPPORT_CATEGORIES,
  SUPPORT_STATUSES,
} from "../model/contactAdmin.js";
import { HTTP400Error, HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";

const sanitizeAttachments = (attachments = []) => (Array.isArray(attachments) ? attachments : [])
  .filter((file) => file?.url && file?.name)
  .slice(0, 5)
  .map(({ url, name, mimeType }) => ({ url: String(url), name: String(name), mimeType: mimeType ? String(mimeType) : undefined }));

const assertId = (id, label = "ticket id") => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HTTP400Error(`Invalid ${label}`);
};

export const createContactAdminService = async ({ customer, customerSnapshot, subject, category, message, attachments }) => {
  if (!subject?.trim() || !category || !message?.trim()) throw new HTTP422Error("Subject, category, and message are required");
  if (!SUPPORT_CATEGORIES.includes(category)) throw new HTTP422Error("Please choose a valid support category");
  const ticket = await ContactAdmin.create({
    customer,
    customerSnapshot,
    subject: subject.trim(),
    category,
    messages: [{ author: customer, authorRole: "customer", body: message.trim(), attachments: sanitizeAttachments(attachments) }],
    adminReplyCount: 0,
    lastMessageAt: new Date(),
  });
  return ticket;
};

export const getContactTicketsService = async ({ customerId, admin = false, page = 1, size = 10, search = "", status, category, sortOrder = "desc" }) => {
  const filter = admin ? {} : { customer: customerId };
  if (status && status !== "all") filter.status = status;
  if (category && category !== "all") filter.category = category;
  if (search?.trim()) {
    const query = { $regex: search.trim(), $options: "i" };
    filter.$or = admin
      ? [{ ticketNumber: query }, { subject: query }, { "customerSnapshot.name": query }, { "customerSnapshot.email": query }]
      : [{ ticketNumber: query }, { subject: query }];
  }
  const safePage = Math.max(1, Number(page) || 1);
  const safeSize = Math.min(50, Math.max(1, Number(size) || 10));
  const [tickets, totalRecords] = await Promise.all([
    ContactAdmin.find(filter)
      .select(`${admin ? "+priority" : ""} -messages`)
      .populate("assignedAdmin", "name email")
      .sort({ lastMessageAt: sortOrder === "asc" ? 1 : -1 })
      .skip((safePage - 1) * safeSize).limit(safeSize).lean(),
    ContactAdmin.countDocuments(filter),
  ]);
  return { tickets, totalRecords, page: safePage, size: safeSize };
};

export const getContactAdminByIdService = async (id, { includePriority = false } = {}) => {
  assertId(id);
  const ticket = await ContactAdmin.findById(id)
    .select(includePriority ? "+priority" : "")
    .populate("assignedAdmin", "name email")
    .populate("messages.author", "name")
    .lean();
  if (!ticket) throw new HTTP404Error("Support ticket not found");
  return ticket;
};

export const addTicketMessageService = async (id, { author, authorRole, body, attachments = [], internal = false }) => {
  if (!body?.trim()) throw new HTTP422Error("A reply message is required");
  const ticket = await ContactAdmin.findById(id);
  if (!ticket) throw new HTTP404Error("Support ticket not found");
  if (authorRole === "customer" && !["open", "waiting_for_customer"].includes(ticket.status)) {
    throw new HTTP400Error("Replies are unavailable for this ticket status");
  }
  ticket.messages.push({ author, authorRole, body: body.trim(), attachments: sanitizeAttachments(attachments), internal });
  if (authorRole === "admin" && !internal) ticket.adminReplyCount += 1;
  ticket.lastMessageAt = new Date();
  if (authorRole === "customer" && ticket.status === "waiting_for_customer") ticket.status = "in_progress";
  if (authorRole === "admin" && !internal && ticket.status === "open") ticket.status = "waiting_for_customer";
  await ticket.save();
  return getContactAdminByIdService(ticket._id, { includePriority: authorRole === "admin" });
};

export const updateContactAdminStatusService = async (id, { status, assignedAdmin }) => {
  assertId(id);
  if (status && !SUPPORT_STATUSES.includes(status)) throw new HTTP422Error(`Invalid status. Must be one of: ${SUPPORT_STATUSES.join(", ")}`);
  if (assignedAdmin && !mongoose.Types.ObjectId.isValid(assignedAdmin)) {
    throw new HTTP400Error("Invalid assigned support staff member");
  }
  const update = {};
  if (status) {
    update.status = status;
    if (status === "resolved") update.resolvedAt = new Date();
    if (status === "closed") update.closedAt = new Date();
  }
  if (assignedAdmin !== undefined) update.assignedAdmin = assignedAdmin || null;
  const ticket = await ContactAdmin.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });
  if (!ticket) throw new HTTP404Error("Support ticket not found");
  return ticket;
};

export const deleteContactAdminService = async (id) => {
  assertId(id);
  const ticket = await ContactAdmin.findByIdAndDelete(id);
  if (!ticket) throw new HTTP404Error("Support ticket not found");
};
