import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from "../../middlewares/student/auth";
import metadata from '../../meta.json';
import {client} from '../../src/db';


export const getMetaData = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const student_id = req.user?.student_id;
    if (!student_id) {
      res.status(401).json({ message: "Unauthenticated" });
      return;
    }
    const studBranch = await client.students.findUnique({
      where: {
        student_id: student_id
      },
      select: {
        branch: true
      }
    });
    if (!studBranch) {
      res.status(200).json({ message: "Cannot find student's branch" });
      return;
    }
    const validBranches = Object.keys(metadata.branches) as Array<keyof typeof metadata.branches>;
    const branch = studBranch.branch;
    if (!validBranches.includes(branch as keyof typeof metadata.branches)) {
      res.status(200).json({ message: "Invalid or unknown branch" });
      return;
    }
    const typedBranch = branch as keyof typeof metadata.branches;
    const requiredDC = metadata.branches[typedBranch].DC;
    const requiredDE = metadata.branches[typedBranch].DE;
    const requiredFE = metadata.total_required_credits - requiredDC - requiredDE;
    const doneCourses = await client.student_done_courses.findMany({
      where: {
        student_id: student_id,
        course_mode: 'regular'  
      },
      include: {
        course: {
          select: {
            credits: true
          }
        }
      }
    });
    const earnedCredits: Record<string, number> = {};
    for (const entry of doneCourses) {
      const type = entry.done_as_course_type;
      const credits = entry.course.credits || 0;
      earnedCredits[type] = (earnedCredits[type] || 0) + credits;
    }

    res.status(200).json({
      required: {
        DC: requiredDC,
        DE: requiredDE,
        FE: requiredFE,
        total: metadata.total_required_credits
      },
      earned: earnedCredits
    });

  } catch (e) {
    console.log("Error in fetching student metadata", e);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
