import express from "express";
import { requireAuth } from "../middleware/authorization.js";
import {
  createContactAdmin, deleteContactAdmin, getContactAdminAssignees, getContactAdminById,
  getContactAdmins, replyToContactAdmin, updateContactAdminStatus,
} from "../controllers/contactAdmin.js";

const router = express.Router();

router.post("/", requireAuth, createContactAdmin);
router.get("/", requireAuth, getContactAdmins);
router.get("/assignees", requireAuth, getContactAdminAssignees);
router.get("/:id", requireAuth, getContactAdminById);
router.post("/:id/replies", requireAuth, replyToContactAdmin);
router.put("/:id/status", requireAuth, updateContactAdminStatus);
router.delete("/:id", requireAuth, deleteContactAdmin);

export default router;
