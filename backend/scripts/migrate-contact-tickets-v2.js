import "dotenv/config";
import mongoose from "mongoose";
import { ContactAdmin } from "../src/model/contactAdmin.js";
import { User } from "../src/model/user.js";

const apply = process.argv.includes("--apply");

const legacyCategory = {
  support: "other",
  "bug report": "technical_problem",
  feedback: "other",
  other: "other",
};

const legacyStatus = {
  open: "open",
  "in progress": "in_progress",
  in_progress: "in_progress",
  resolved: "resolved",
  closed: "closed",
};

const toTicketNumber = (ticket) => {
  const date = new Date(ticket.createdAt || Date.now());
  const prefix = Number.isNaN(date.valueOf()) ? "LEGACY" : date.toISOString().slice(0, 10).replaceAll("-", "");
  return `SUP-${prefix}-${String(ticket._id).slice(-8).toUpperCase()}`;
};

async function migrateLegacyTickets() {
  const tickets = await ContactAdmin.collection
    .find({ $or: [{ customer: { $exists: false } }, { ticketNumber: { $exists: false } }] })
    .toArray();
  let migrated = 0;
  const skipped = [];

  for (const ticket of tickets) {
    const email = String(ticket.email || "").trim().toLowerCase();
    const customer = email ? await User.findOne({ email }).select("name email phone").lean() : null;
    if (!customer) {
      skipped.push({ id: String(ticket._id), email: email || "missing email" });
      continue;
    }

    const createdAt = ticket.createdAt || new Date();
    const lastMessageAt = ticket.updatedAt || createdAt;
    const status = legacyStatus[ticket.status] || "open";
    const update = {
      customer: customer._id,
      customerSnapshot: {
        name: customer.name || "Customer",
        email: customer.email,
        phone: customer.phone || ticket.phoneNumber || ticket.contactNumber || "",
      },
      ticketNumber: ticket.ticketNumber || toTicketNumber(ticket),
      subject: String(ticket.subject || ticket.type || "Support request").slice(0, 200),
      category: legacyCategory[String(ticket.type || "").toLowerCase()] || "other",
      status,
      priority: ticket.priority || "normal",
      messages: Array.isArray(ticket.messages) && ticket.messages.length
        ? ticket.messages
        : [{
          author: customer._id,
          authorRole: "customer",
          body: String(ticket.message || "Imported support request").slice(0, 4000),
          attachments: [],
          internal: false,
          createdAt,
        }],
      adminReplyCount: Number(ticket.adminReplyCount || 0),
      lastMessageAt,
      ...(status === "resolved" ? { resolvedAt: ticket.resolvedAt || lastMessageAt } : {}),
      ...(status === "closed" ? { closedAt: ticket.closedAt || lastMessageAt } : {}),
    };

    if (apply) {
      await ContactAdmin.collection.updateOne(
        { _id: ticket._id },
        { $set: update, $unset: { message: "", email: "", phoneNumber: "", contactNumber: "", type: "" } },
      );
    }
    migrated += 1;
  }

  return { discovered: tickets.length, migrated, skipped };
}

if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required.");
await mongoose.connect(process.env.MONGO_URI);
try {
  const result = await migrateLegacyTickets();
  console.log(`${apply ? "Migrated" : "Dry run"}: ${result.migrated}/${result.discovered} legacy support tickets.`);
  if (result.skipped.length) {
    console.log(`Skipped ${result.skipped.length} ticket(s) without a matching user. Review before manual migration:`, result.skipped);
  }
  if (!apply) console.log("No data was changed. Back up the database, then run with --apply.");
} finally {
  await mongoose.disconnect();
}
