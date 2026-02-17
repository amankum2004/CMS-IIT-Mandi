import { Request, Response } from "express";
import {client} from "../../src/db";
import { v4 as uuidv4 } from "uuid";
import { $Enums } from "@prisma/client";

export async function getCourseHelpers(req: Request, res: Response): Promise<void> {
  try {
    const { course_id } = req.query;
    if (!course_id || typeof course_id !== "string") {
      res.status(400).json({ message: "course_id query parameter is required" });
      return;
    }

    const matchedCourses = await client.final_courses.findMany({
      where: {
        OR: [
          { course_code: course_id },
          { course_id: course_id },
        ],
      },
      select: { course_id: true },
    });

    if (!matchedCourses || matchedCourses.length === 0) {
      res.status(404).json({ message: "No courses found matching the provided course_id" });
      return;
    }

    const courseIds = matchedCourses.map((c) => c.course_id);

    const helpers = await client.course_helper.findMany({
      where: { course_id: { in: courseIds } },
      orderBy: { branch: "asc" },
    });

    res.status(200).json({ helpers });
  } catch (error) {
    console.error("getCourseHelpers error:", error);
    res.status(500).json({ message: "Error fetching course helpers" });
  }
}

export async function addCourseHelper(req: Request, res: Response): Promise<void> {
  try {
    const { course_code, branch, program, course_type, semester, year } = req.body;

    if (!course_code || !branch || !program || !course_type || !semester || !year) {
      res.status(400).json({ message: "Missing required fields." });
      return;
    }

    const course = await client.final_courses.findMany({
      where: { course_code: course_code }, // frontend sends course_code in course_id temporarily
    });

    if (!course || course.length === 0) {
      res.status(400).json({ message: `Invalid course_code: ${course_code}` });
      return;
    }

    const newHelper = await client.course_helper.create({
      data: {
        uid: uuidv4(),
        course_id: course[0].course_id,
        branch,
        program,
        course_type,
        semester,
        year,
      },
    });

    res.status(201).json({ message: "Course helper added.", helper: newHelper });
  } catch (e) {
    console.error("addCourseHelper error:", e);
    res.status(500).json({ message: "Could not add course helper." });
  }
}

export async function updateCourseHelper(req: Request, res: Response): Promise<void> {
  try {
    const { course_helper_uid, branch, program, course_type, semester, year } = req.body;

    if (!course_helper_uid) {
      res.status(400).json({ message: "uid (course_helper id) is required." });
      return;
    }

    const updateData: {
      course_id?: string;
      branch?: string;
      program?: string;
      course_type?: $Enums.fixed_course_type;
      semester?: $Enums.semesters;
      year?: string;
    } = {};

    // if (course_code) {
    //   const courses = await client.final_courses.findMany({
    //     where: { course_code },
    //   });
    //   if (!courses || courses.length === 0) {
    //     res.status(400).json({ message: `Invalid course_code: ${course_code}` });
    //     return;
    //   }
    //   updateData.course_id = courses[0].course_id;
    // }

    if (branch !== undefined) updateData.branch = branch;
    if (program !== undefined) updateData.program = program;
    if (course_type !== undefined) updateData.course_type = course_type;
    if (semester !== undefined) updateData.semester = semester;
    if (year !== undefined) updateData.year = year;

    const updated = await client.course_helper.update({
      where: { uid: course_helper_uid },
      data: updateData,
      include: { course: true },
    });

    res.status(200).json({ message: "Course helper updated", helper: updated });
  } catch (e) {
    console.error("updateCourseHelper error:", e);
    res.status(500).json({ message: "Could not update course helper." });
  }
}

export async function deleteCourseHelper(req: Request, res: Response): Promise<void> {
  try {
    const { course_helper_uid } = req.body;
    if (!course_helper_uid) {
      res.status(400).json({ message: "uid is required" });
      return;
    }
    await client.course_helper.delete({ where: { uid: course_helper_uid } });
    res.status(200).json({ message: "Course helper deleted", course_helper_uid });
  } catch (e) {
    console.error("deleteCourseHelper error:", e);
    res.status(500).json({ message: "Could not delete course helper" });
  }
}
