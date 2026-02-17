import { Request, Response } from "express";
import { client } from "../../src/db";


// Get list of all (pending) faculty course requests for approval
export async function getFacultyListing(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const approvalListing = await client.prof_course_req.findMany({
      where: {
        accept_reject: false, 
      },
      include: {
        professor: {
          select: {
            iid: true,
            prof_name: true,
            prof_email: true,
            school: true,
          },
        },
        pre_final_course: {
          select: {
            course_id: true,
            course_code: true,
            course_name: true,
            school: true,
            lecture: true,
            tutorial: true,
            practical: true,
            credits: true,
            status: true,
          },
        },
      },
      orderBy: {
        request_id: "asc",
      },
    });

    res.status(200).json({ facultyRequests: approvalListing });
  } catch (error) {
    console.error("Error fetching faculty course requests:", error);
    res.status(500).json({ message: "Server error: unable to fetch requests" });
  }
}

// // Approve a faculty course request
// export async function approveProfCourseReq(
//   req: Request,
//   res: Response
// ): Promise<void> {
//   try {
//     const { request_id } = req.body;
//     if (!request_id) {
//       res.status(400).json({ message: "request_id is required" });
//       return;
//     }

//     await client.prof_course_req.update({
//       where: { request_id },
//       data: { accept_reject: true },
//     });

//     res.status(200).json({ message: "Approved", request_id });
//   } catch (e) {
//     console.error("approve error", e);
//     res.status(500).json({ message: "Server error" });
//   }
// }
import { v4 as uuidv4 } from 'uuid';

// Approve a faculty course request
export async function approveProfCourseReq(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { request_id } = req.body;
    if (!request_id) {
      res.status(400).json({ message: "request_id is required" });
      return;
    }

    const courseRequest = await client.prof_course_req.findUnique({
      where: { request_id },
      include: {
        pre_final_course: true,
        professor: true,
      },
    });

    if (!courseRequest) {
      res.status(404).json({ message: "Course request not found" });
      return;
    }

    if (courseRequest.accept_reject === true) {
      res.status(400).json({ message: "Request already approved" });
      return;
    }

    const newFinalCourseId = uuidv4();
    const finalCourse = await client.final_courses.create({
      data: {
        course_id: newFinalCourseId,
        course_code: courseRequest.pre_final_course.course_code,
        course_name: courseRequest.pre_final_course.course_name,
        school: courseRequest.pre_final_course.school,
        lecture: courseRequest.pre_final_course.lecture,
        tutorial: courseRequest.pre_final_course.tutorial,
        practical: courseRequest.pre_final_course.practical,
        credits: courseRequest.pre_final_course.credits,
        slot: courseRequest.slot, 
      },
    });

    await client.prof_course.create({
      data: {
        uid: uuidv4(),
        iid: courseRequest.iid,
        course_id: newFinalCourseId,
      },
    });

    // Update the request status to approved
    await client.prof_course_req.update({
      where: { request_id },
      data: { accept_reject: true },
    });

    res.status(200).json({
      message: "Approved",
      request_id,
      final_course_id: newFinalCourseId,
      course_code: finalCourse.course_code,
    });
  } catch (e) {
    console.error("approve error", e);
    res.status(500).json({ message: "Server error" });
  }
}

// Reject a faculty course request, it IS NOT ACTUALLY NEEDED IN V1 but its there just in-case
export async function rejectProfCourseReq(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { request_id } = req.body;
    if (!request_id) {
      res.status(400).json({ message: "request_id is required" });
      return;
    }

    await client.prof_course_req.update({
      where: { request_id },
      data: { accept_reject: false },
    });

    res.status(200).json({ message: "Rejected", request_id });
  } catch (e) {
    console.error("reject error", e);
    res.status(500).json({ message: "Server error" });
  }
}


