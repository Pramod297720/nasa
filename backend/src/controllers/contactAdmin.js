import asyncHandler from "express-async-handler";
import {
  addTicketMessageService, createContactAdminService, deleteContactAdminService,
  getContactAdminByIdService, getContactTicketsService, updateContactAdminStatusService,
} from "../services/contactAdmin.js";
import { User } from "../model/user.js";
import { isAdmin } from "../helpers/isAdminCheckHelper.js";
import { HTTP403Error, HTTP404Error } from "../errors/httpErrors.js";
import { mapIds } from "../utils/mapIds.js";

const getActor = async (req) => {
  const user = await User.findById(req.userId).select("name email phone role");
  if (!user) throw new HTTP403Error("Unauthorized");
  return user;
};

const canAccessTicket = (ticket, user) => isAdmin(user) || ticket.customer?.toString() === user._id.toString();
const customerSafeTicket = (ticket, user) => {
  if (isAdmin(user)) return ticket;
  return {
    ...ticket,
    messages: (ticket.messages || []).filter((message) => !message.internal),
  };
};

export const createContactAdmin = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  const ticket = await createContactAdminService({
    customer: user._id,
    customerSnapshot: { name: user.name, email: user.email, phone: user.phone || req.body.phone || "" },
    subject: req.body.subject,
    category: req.body.category,
    message: req.body.message,
    attachments: req.body.attachments,
  });
  res.status(201).json({ success: true, message: "Your support request has been submitted successfully.", data: mapIds(ticket) });
});

export const getContactAdmins = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  const result = await getContactTicketsService({
    customerId: user._id,
    admin: isAdmin(user),
    page: req.query.page,
    size: req.query.size,
    search: req.query.search,
    status: req.query.status,
    category: req.query.category || req.query.type,
    sortOrder: req.query.sortOrder,
  });
  res.json({
    success: true,
    data: mapIds(result.tickets),
    pagination: { totalRecords: result.totalRecords, page: result.page, size: result.size, totalPages: Math.ceil(result.totalRecords / result.size) },
  });
});

export const getContactAdminAssignees = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  if (!isAdmin(user)) throw new HTTP403Error("Admin access required");

  const admins = await User.find({ role: { $in: ["admin", "super_admin"] } })
    .select("name email")
    .sort({ name: 1 })
    .lean();
  res.json({ success: true, data: mapIds(admins) });
});

export const getContactAdminById = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  const ticket = await getContactAdminByIdService(req.params.id, { includePriority: isAdmin(user) });
  if (!canAccessTicket(ticket, user)) throw new HTTP404Error("Support ticket not found");
  res.json({ success: true, data: mapIds(customerSafeTicket(ticket, user)) });
});

export const replyToContactAdmin = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  const ticket = await getContactAdminByIdService(req.params.id);
  if (!canAccessTicket(ticket, user)) throw new HTTP404Error("Support ticket not found");
  const updated = await addTicketMessageService(req.params.id, {
    author: user._id,
    authorRole: isAdmin(user) ? "admin" : "customer",
    body: req.body.message,
    attachments: req.body.attachments,
    internal: Boolean(req.body.internal) && isAdmin(user),
  });
  res.json({ success: true, message: "Reply added successfully.", data: mapIds(customerSafeTicket(updated, user)) });
});

export const updateContactAdminStatus = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  if (!isAdmin(user)) throw new HTTP403Error("Admin access required");
  if (req.body.assignedAdmin) {
    const assignee = await User.findById(req.body.assignedAdmin).select("role");
    if (!assignee || !isAdmin(assignee)) throw new HTTP404Error("Assigned support staff member was not found");
  }
  const updated = await updateContactAdminStatusService(req.params.id, req.body);
  res.json({ success: true, data: mapIds(updated) });
});

export const deleteContactAdmin = asyncHandler(async (req, res) => {
  const user = await getActor(req);
  if (!isAdmin(user)) throw new HTTP403Error("Admin access required");
  await deleteContactAdminService(req.params.id);
  res.json({ success: true, message: "Support ticket deleted." });
});
