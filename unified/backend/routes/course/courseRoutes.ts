import { coursesCheck, getAllCourses,getCourseById, getCoursesByCode, deleteCourse, getCourses, getMyCourses, getMyDoneCourses, getAllCourseAnnouncements, getAllCoursesQueries ,getAllAnnouncements, getAllAnnouncementQueries, updateCourse, createCourse, createPreFinalCourse} from "../../controllers/course/courseController";
import { checkAdmin, verifyToken } from "../../middlewares/course/auth";
import { Router } from "express";

const router = Router();

router.get("/", coursesCheck);
router.get("/final_courses", getAllCourses);
router.get("/get_pre_reg_courses", getCourses);
router.get("/course_announcements", getAllCourseAnnouncements);
router.get("/course_announcement_queries", getAllCoursesQueries);
router.get("/my_courses", verifyToken, getMyCourses);
router.get("/my_done_courses", verifyToken, getMyDoneCourses);
router.get("/all_courses", getAllCourses);  
router.get("/all_announcements", getAllAnnouncements);
router.get("/all_announcement_queries", getAllAnnouncementQueries);
router.post("/by-code", checkAdmin, getCoursesByCode);
router.post("/delete", checkAdmin, deleteCourse);
router.post("/get", checkAdmin, getCourseById);
router.post("/update/course", checkAdmin, updateCourse);
router.post("/create", checkAdmin, createCourse);
router.post("/pre_final/create", checkAdmin, createPreFinalCourse);
export default router;


