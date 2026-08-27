import express from "express"

import { isAuth } from "../middleware/isAuth.js";
import { getGroups, getGroup, createGroup, updateGroup, deleteGroup } from "../controllers/group.js";

const router = express.Router();

router.get('/', isAuth, getGroups);
router.get('/:id', isAuth, getGroup);
router.post('/', isAuth, createGroup);
router.patch('/:id', isAuth, updateGroup);
router.delete('/:id', isAuth, deleteGroup);

export default router;

