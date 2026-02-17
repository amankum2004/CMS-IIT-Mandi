import express from "express";
import {
  createProfessor,
  searchProfessorByEmail,
  getProfessorById,
  updateProfessor
} from "../../controllers/faculty/professors";
import { checkAdmin } from "../../middlewares/course/auth";
const router = express.Router();
router.post("/create", checkAdmin, createProfessor);
router.post("/search", checkAdmin, searchProfessorByEmail);
router.post("/get", checkAdmin, getProfessorById);
router.post("/update", checkAdmin, updateProfessor);
export default router;
