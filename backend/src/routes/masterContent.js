import express from "express";

import { isAuth } from "../middleware/isAuth.js";
import {
    getMasterContentKeys,
    getAllMasterContent,
    getMasterContentByKey,
    getMasterContentById,
    createMasterContent,
    updateMasterContent,
    deleteMasterContent
} from "../controllers/masterContent.js";

const router = express.Router();

router.get('/keys', getMasterContentKeys);
router.get('/', getAllMasterContent);
router.get('/key/:key', getMasterContentByKey);
router.get('/:id', getMasterContentById);
router.post('/', isAuth, createMasterContent);
router.patch('/:id', isAuth, updateMasterContent);
router.delete('/:id', isAuth, deleteMasterContent);

export default router;
