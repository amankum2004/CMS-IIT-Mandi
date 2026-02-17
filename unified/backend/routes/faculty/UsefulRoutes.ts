import { Router, Request, Response } from "express";
import * as UsefulController from "../../controllers/faculty/UsefulController";
import verifyToken from "../../middlewares/faculty/auth";
import { AuthenticatedRequest } from "../../middlewares/faculty/auth";

const router = Router();

router.put("/request_course", UsefulController.requestCourse);
router.put("/pre_registration_accept_reject", UsefulController.accept_reject_students);
router.put("/professor/login", UsefulController.login);
router.get("/token_check", verifyToken, (req: AuthenticatedRequest, res: Response) => {
  // Now req.user is properly typed thanks to our AuthenticatedRequest interface
  // req.user will contain the decoded JWT payload (iid, email, etc.)
  res.status(200).json({ 
    message: 'Token verified successfully!', 
    user: req.user 
  });
}); 
router.get("/pre_final_courses", UsefulController.pre_final_courses);
router.get("/requested_courses/:iid", UsefulController.requested_courses);
router.get("/professor/logout", UsefulController.logout);
router.get("/pre_registered_data/:iid", UsefulController.pre_registered_data);

export default router;