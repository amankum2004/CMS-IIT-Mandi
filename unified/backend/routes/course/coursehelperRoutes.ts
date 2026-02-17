import express from "express";
import { checkAdmin } from "../../middlewares/course/auth";
import {
  getCourseHelpers,
  addCourseHelper,
  updateCourseHelper,
  deleteCourseHelper,
} from "../../controllers/course/courseHelper";
const router = express.Router();

router.post("/get", checkAdmin, getCourseHelpers);     
router.post("/add", checkAdmin, addCourseHelper);        
router.post("/update", checkAdmin, updateCourseHelper);  
router.post("/delete", checkAdmin, deleteCourseHelper); 

export default router;
