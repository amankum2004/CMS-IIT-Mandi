import express from 'express';
import {getStudentDetails, createNewStudent, updateStudentPass, UpdateStudent, login,loginAsAdmin, getStudentDetailsAdmin} from '../../controllers/student/student'
import {checkStudent, checkAdmin, checkStudentQP} from '../../middlewares/student/role_check'
import { verifyToken } from '../../middlewares/student/auth';
import { getMetaData } from '../../controllers/student/utils';
const router = express.Router();
/// ONE IMPORTANT OPTIMIZATION TO BE DONE:
/// In CheckStudent, we can add student object after checking, so that we dont need to 
/// again query DB for this
router.get('/details', verifyToken, checkStudent,getStudentDetails);
router.post('/details_admin', checkAdmin,getStudentDetailsAdmin); // i had to
router.get('/utils', verifyToken, checkStudent, getMetaData);
router.post('/create', checkAdmin, createNewStudent);
router.post('/newpass', verifyToken, checkStudent, updateStudentPass);
router.post('/update', checkAdmin, UpdateStudent);
router.post('/login', login);
router.post('/login_admin', loginAsAdmin);
export default router;