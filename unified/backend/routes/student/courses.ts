import express from 'express';
import {
  dePreRegisterForCourse,
  deRegisterForCourse,
  getDoneCoursesForStudent,
  getPreRegCoursesForStudent,
  getRegCoursesForStudent,
  getSlotWiseAllowedPreRegCourses,
  getSlotWiseAllowedRegCourses,
  getSlotWisePreRegCourses,
  getSlotWiseRegCourses,
  preRegisterForCourse,
  registerForCourse
} from '../../controllers/student/course';

import {
  checkCreditsPrereg,
  checkCreditsReg,
  CheckHSSCredits,
  DoneCheck,
  PreventFEReg,
  PreventFEPreReg,
  CheckSlotPreReg,
  CheckSlotReg,
  preventRePreReg,
  preventReReg
} from '../../middlewares/student/course_checks';

import {
  checkStudent
} from '../../middlewares/student/role_check'
import { verifyToken } from '../../middlewares/student/auth';
const router = express.Router();
router.get('/allowed/reg',verifyToken,checkStudent, getSlotWiseAllowedRegCourses);
router.get('/allowed/prereg',verifyToken, getSlotWiseAllowedPreRegCourses);
// get methods only
router.get('/done',verifyToken,checkStudent,getDoneCoursesForStudent);
router.get('/prereg',verifyToken, checkStudent,getPreRegCoursesForStudent);
router.get('/reg',verifyToken, checkStudent,getRegCoursesForStudent);
router.get('/slot-wise/prereg',verifyToken,checkStudent, getSlotWisePreRegCourses);
router.get('/slot-wise/reg',verifyToken,checkStudent, getSlotWiseRegCourses);

/// ONE IMPORTANT OPTIMIZATION TO BE DONE:
/// In CheckStudent, we can add student object after checking, so that we dont need to 
/// again query DB for this
router.post(
  '/prereg/single/:course_id'
,verifyToken,
  checkStudent,
  preventRePreReg,
  checkCreditsPrereg,
  DoneCheck,
  CheckSlotPreReg,
  CheckHSSCredits,
  PreventFEPreReg,
  preRegisterForCourse
);

router.post(
  '/reg/single/:course_id',verifyToken,
  checkStudent,
  preventReReg,
  checkCreditsReg,
  DoneCheck,
  CheckSlotReg,
  CheckHSSCredits,
  PreventFEReg,
  registerForCourse
);
router.post('/dereg/single/:course_id',verifyToken,checkStudent, deRegisterForCourse);
router.post('/deprereg/single/:course_id',verifyToken, checkStudent, dePreRegisterForCourse);
export default router;
