import { Router } from "express";
import { changeState, getState } from "../controllers/state";
import { checkAdmin } from "../middlewares/student/role_check";
const router = Router();
router.get("/state", getState)
router.post("/change", checkAdmin, changeState);

export default router;