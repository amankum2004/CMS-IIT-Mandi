import { getFacultyListing, approveProfCourseReq, rejectProfCourseReq } from "../../controllers/course/courseFaculty";
import { checkAdmin} from "../../middlewares/course/auth";
import { Router } from "express";

const router = Router();
router.post("/prof_course_req", checkAdmin, getFacultyListing);
router.post('/prof_course_req/approve', checkAdmin, approveProfCourseReq);
router.post('/prof_course_req/reject', checkAdmin, rejectProfCourseReq);
export default router;


