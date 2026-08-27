import express from "express";
import { HTTP400Error, HTTP422Error } from "../errors/httpErrors.js";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { uploadFileToCloudinary, deleteFileFromCloudinary, generateSignedUrl } from "../services/cloudinary.js";
import { requireAuth, requireAdmin } from "../middleware/authorization.js";

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

router.post("/", requireAuth, upload.single("files"), async (req, res) => {
    try {
        const uploadResult = await uploadFileToCloudinary(req.file, "temp");
        res.json({ success: true, message: "File uploaded successfully", data: uploadResult });
    } catch (error) {
        console.error("Error uploading file:", error);
        res.status(500).json({ success: false, message: "Error uploading file", error: error.message });
    }
});

router.get("/get-signedurl", requireAuth, async (req, res, next) => {
    const { file, resourceType } = req.query;
    if (!file) {
        return next(new HTTP400Error("File parameter is required"));
    }
    try {
        const signedUrl = await generateSignedUrl(file, resourceType || "raw");
        if (!signedUrl) {
            return next(new HTTP422Error("Failed to generate signed URL"));
        }
        return res.json({ signedUrl });
    } catch (error) {
        console.error("Error generating signed URL:", error);
        next(error);
    }
});

router.post("/multiple", requireAuth, upload.array("files"), async (req, res) => {
    if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: "No files uploaded" });
    }
    try {
        const uploadPromises = req.files.map(file => uploadFileToCloudinary(file, "temp"));
        const uploadResults = await Promise.all(uploadPromises);
        res.json({
            success: true,
            message: "Files uploaded successfully",
            data: uploadResults,
        });
    } catch (error) {
        console.error("Error uploading files:", error);
        res.status(500).json({
            success: false,
            message: "Error uploading files",
            error: error.message,
        });
    }
});

router.delete("/", requireAuth, requireAdmin, async (req, res) => {
    const { publicId, resourceType } = req.body;
    if (!publicId || !resourceType) {
        throw new HTTP422Error("publicId and resourceType are required");
    }
    try {
        const result = await deleteFileFromCloudinary(publicId, resourceType);
        if (result.result === "ok") {
            res.json({ success: true, message: "File deleted successfully" });
        } else {
            res.status(500).json({ success: false, message: "Error deleting file", error: result });
        }
    } catch (error) {
        console.error("Error deleting file:", error);
        res.status(500).json({ success: false, message: "Error deleting file", error: error.message });
    }
});
export default router;
