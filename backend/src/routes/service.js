import express from "express";
import { getServices, getServiceById, createService, updateService, deleteService, restoreService } from "../controllers/service.js";
import { isAuth } from "../middleware/isAuth.js";

const router = express.Router();

router.get("/", getServices);
router.get("/:id", getServiceById);
router.post("/", isAuth, createService);
router.put("/:id", isAuth, updateService);
router.delete("/:id", isAuth, deleteService);
router.patch("/restore/:id", isAuth, restoreService);

export default router;
