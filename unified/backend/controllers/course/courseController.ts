import { Request, Response } from "express";
import { client } from "../../src/db";
import { AuthRequest } from "../../middlewares/course/auth";
import { course_query_type, announcement_query_type, semesters} from "@prisma/client";
import {v4 as uuid} from 'uuid';
// interface Course {
//   course_id: string;
//   course_code: string;
//   course_name: string;
//   school: string;
//   slot: string;
//   credits: number;
//   lecture: number;
//   tutorial: number;
//   practical: number;
//   type: string;
//   status: boolean;
// }


function coursesCheck(req: Request, res: Response): void {
    res.status(200).json({
        message: "Courses service is listening"
    });
}


async function getCourses(req: Request, res: Response): Promise<void> {
  try {
    const { school, branch, semester, year, student_id } = req.query as {
      school?: string;
      branch?: string;
      semester?: string;
      year?: string;
      student_id?: string;
    };
    // Validate required parameters without returning a value
    if (!school || !branch || !semester || !year) {
      res.status(400).json({ 
        error: "Missing required parameters: school, branch, semester, or year" 
      });
      return; // Simply return void after sending response
    }
    // Fetch courses with their helpers
    const courses = await client.final_courses.findMany({
      where: {
        school,
        course_helpers: {
          some: {
            branch,
            semester: semester as semesters,
            year,
          },
        },
      },
      include: {
        course_helpers: {
          where: {
            branch,
            semester: semester as semesters,
            year,
          },
        },
      },
    });

    // Get pre-registered courses if student_id exists
    let preRegisteredCourseIds = new Set<string>();
    if (student_id) {
      const preRegistered = await client.student_pre_registered.findMany({
        where: { student_id },
        select: { course_id: true },
      });
      preRegisteredCourseIds = new Set(preRegistered.map((c) => c.course_id));
    }

    // Transform results
    const result = courses.map((course) => {
      const helper = course.course_helpers[0];
      
      return {
        course_id: course.course_id,
        course_code: course.course_code,
        course_name: course.course_name,
        school: course.school,
        slot: course.slot,
        credits: course.credits,
        lecture: course.lecture,
        tutorial: course.tutorial,
        practical: course.practical,
        type: helper?.course_type ?? "Unknown",
        status: student_id 
          ? !preRegisteredCourseIds.has(course.course_id) 
          : true,
      };
    });

    res.status(200).json({ final_courses: result });
  } catch (error) {
    console.error("getCourses error:", error);
    res.status(500).json({ msg: "Server Error, can't fetch offered courses" });
  }
}


async function getMyCourses(req: AuthRequest, res: Response): Promise<void> {
    try {
        if (!req.user || !req.user.student_id) {
            res.status(400).json({ "msg": "Student ID is required" });
            return;
        }
        const student_id  = req.user.student_id;
        const myCourses = await client.student_registered.findMany({
            where: {
                student_id: student_id,
            },
            include: {
                course: true
            }
        });
        res.status(200).json({ "my_courses": myCourses });
    }catch (error) {
        res.status(500).json({ "msg": `Server Error, can't fetch my courses ${error}` });
    }
}
async function getMyDoneCourses(req: AuthRequest, res: Response): Promise<void> {
    try {
        if (!req.user || !req.user.student_id) {
            res.status(400).json({ "msg": "Student ID is required" });
            return;
        }
        const student_id = req.user.student_id;
        const myCourses = await client.student_done_courses.findMany({
            where: {
                student_id: student_id,
            },
            include: {
                course: true
            }
        }); 
        res.status(200).json({ "my_courses": myCourses });
    }
    catch (error) {
        res.status(500).json({ "msg": "Server Error, can't fetch my courses", "error":error });
    }
}

async function getAllCourseAnnouncements(req: Request, res: Response): Promise<void> {
    try {
        const announcements = await client.course_announcement.findMany({});
        res.status(200).json({ "course_announcements": announcements });
    }
    catch (error) {
        res.status(500).json({ "msg": "Server Error, can't fetch course announcements" , "error":error});
    }
}

async function getAllCoursesQueries(req: Request, res: Response): Promise<void> {
    try {
     
        const { student_id, course_id, announcement_id } = req.body;
        const { query_type } = req.query;
        if (!student_id || !course_id || !announcement_id || !query_type) {
            res.status(400).json({ "msg": "Student ID, Course ID and Announcement ID and Query type are required" });
            return;
        }
        const filter  = {
            student_id: String(student_id),
            course_id: String(course_id),
            announcement_id: String(announcement_id)
        }
        if (!query_type && !Object.values(course_query_type).includes(query_type as course_query_type)) {
            //@ts-expect-error please dont
            filter['query_type'] = query_type as course_query_type;
        }
        const courseQueries = await client.course_queries.findMany({
            where: filter,
            include: {
                course: true
            }
        });
        res.status(200).json({ "courseQueries": courseQueries });
    }
    catch (error) {
        res.status(500).json({ "msg": `Server Error, can't fetch courses queries ${error}` });
    }
}

async function getAllCourses(req: Request, res: Response): Promise<void> {
    try {
        const courses = await client.final_courses.findMany({
            include: {
                prof_course: {
                    include: {
                        professor: true,
                    },
                },
            },
        });

        res.status(200).json({ final_courses: courses });
    } catch (error) {
        res.status(500).json({ msg: `Server Error, can't fetch all courses: ${error}` });
    }
}


async function getAllAnnouncements(req: Request, res: Response): Promise<void> {
    try {
        const announcements = await client.announcement.findMany({});
        res.status(200).json({ "course_announcements": announcements });
    } catch (error) {
        res.status(500).json({ "msg": "Server Error, can't fetch all course announcements" , "error":error});
    }
}

async function getAllAnnouncementQueries(req: Request, res: Response): Promise<void> {
    try {
        const { student_id, announcement_id } = req.body;
        const { query_type } = req.query;
        if (!student_id || !announcement_id) {
            res.status(400).json({ "msg": "Student ID and Announcement ID are required" });
            return;
        }
        const filter = {
            student_id: String(student_id),
            announcement_id: String(announcement_id)
        }
        if(!query_type && !Object.values(announcement_query_type).includes(query_type as announcement_query_type)) {
            // @ts-expect-error please
            filter['query_type'] = query_type as announcement_query_type;
        }
        const announcements = await client.announcement_queries.findMany({
            where: filter
        });
        res.status(200).json({ "AnnouncementQueries": announcements });
    } catch (error) {
        res.status(500).json({ "msg": "Server Error, can't fetch  announcement queries" , "error":error});
    }
}




async function createCourse(req: Request, res: Response): Promise<void> {
  try {
    const {
      course_code,
      course_name,
      school,
      lecture,
      tutorial,
      practical,
      credits,
      slot,
    } = req.body;

    if (
      !course_code ||
      !course_name ||
      !school ||
      lecture == null ||
      tutorial == null ||
      practical == null ||
      credits == null
    ) {
      res.status(400).json({ error: "Missing required course fields" });
      return;
    }

    const newCourse = await client.final_courses.create({
      data: {
        course_id: uuid(),
        course_code,
        course_name,
        school,
        lecture,
        tutorial,
        practical,
        credits,
        slot: slot || "N",
      },
    });

    res.status(201).json({ message: "Course created successfully", course: newCourse });
  } catch (error) {
    console.error("createCourse error:", error);
    res.status(500).json({ msg: "Server Error, can't create course" });
  }
}



async function createPreFinalCourse(req: Request, res: Response): Promise<void> {
  try {
    const {
      course_code,
      course_name,
      school,
      lecture,
      tutorial,
      practical,
      credits,
    } = req.body;
    if (
      !course_code ||
      !course_name ||
      !school ||
      lecture == null ||
      tutorial == null ||
      practical == null ||
      credits == null
    ) {
      res.status(400).json({ error: "Missing required course fields" });
      return;
    }
    const newCourse = await client.pre_final_courses.create({
      data: {
        course_id: uuid(),
        course_code,
        course_name,
        school,
        lecture,
        tutorial,
        practical,
        credits,
      },
    });
    res.status(201).json({ message: "Pre-Final Course created successfully", course: newCourse });
  } catch (error) {
    console.error("createPreFinalCourse error:", error);
    res.status(500).json({ msg: "Server Error, can't create course" });
  }
}


// async function updateCourse(req: Request, res: Response): Promise<void> {
//   try {
//     const { course_id } = req.body;
//     if (!course_id) {
//       res.status(400).json({ error: "course_id is required" });
//       return;
//     }
//     const {
//       course_code,
//       course_name,
//       school,
//       lecture,
//       tutorial,
//       practical,
//       credits,
//       slot,
//       status,
//     } = req.body;
//     const updateData: {
//     course_code?: string;
//     course_name?: string;
//     school?: string;
//     lecture?: number;
//     tutorial?: number;
//     practical?: number;
//     credits?: number;
//     slot?: string;
//     status?: boolean;
//     } = {};
//     if (course_code !== undefined) updateData.course_code = course_code;
//     if (course_name !== undefined) updateData.course_name = course_name;
//     if (school !== undefined) updateData.school = school;
//     if (lecture !== undefined) updateData.lecture = lecture;
//     if (tutorial !== undefined) updateData.tutorial = tutorial;
//     if (practical !== undefined) updateData.practical = practical;
//     if (credits !== undefined) updateData.credits = credits;
//     if (slot !== undefined) updateData.slot = slot;
//     if (status !== undefined) updateData.status = status;

//     const updated = await client.final_courses.update({
//       where: { course_id },
//       data: updateData,
//     });
//     res.status(200).json({ message: "Course updated successfully", course: updated });
//   } catch (error) {
//     console.error("updateCourse error:", error);
//     res.status(500).json({ msg: "Server Error, can't update course" });
//   }
// }

// async function deleteCourse(req: Request, res: Response): Promise<void> {
//   try {
//     const { course_id } = req.body;
//     if (!course_id) {
//       res.status(400).json({ error: "course_id is required" });
//       return;
//     }

//     await client.final_courses.delete({
//       where: { course_id },
//     });

//     res.status(200).json({ message: "Course deleted successfully", course_id });
//   } catch (error) {
//     console.error("deleteCourse error:", error);
//     res.status(500).json({ msg: "Server Error, can't delete course" });
//   }
// }


export const getCoursesByCode = async (req: Request, res: Response) => {
  try {
    const { course_code } = req.body;
    if (!course_code) {
      res.status(400).json({ message: "course_code is required" });
      return;
    }
    const courses = await client.final_courses.findMany({
      where: { course_code },
      include: { course_helpers: true }
    });

    res.status(200).json({ courses });
  } catch (err) {
    console.error("Error in getCoursesByCode:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteCourse = async (req: Request, res: Response) => {
  try {
    const { course_id } = req.body;
    if (!course_id) {
      res.status(400).json({ message: "course_id is required" });
      return;
    }

    // Delete helpers first
    await client.course_helper.deleteMany({ where: { course_id } });

    await client.final_courses.delete({ where: { course_id } });

    res.status(200).json({ message: "Course deleted successfully" });
  } catch (err) {
    console.error("Error in deleteCourse:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getCourseById = async (req: Request, res: Response) => {
  try {
    const { course_id } = req.body;
    if (!course_id) {
      res.status(400).json({ message: "course_id is required" });
      return;
    }

    const course = await client.final_courses.findUnique({
      where: { course_id }
    });

    if (!course) {
      res.status(404).json({ message: "Course not found" });
      return;
    }

    res.status(200).json({ course });
  } catch (err) {
    console.error("Error in getCourseById:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};


export const updateCourse = async (req: Request, res: Response) => {
  try {
    const {
      course_id,
      course_code,
      course_name,
      school,
      lecture,
      tutorial,
      practical,
      credits,
      slot
    } = req.body;

    if (!course_id) {
      res.status(400).json({ message: "course_id is required" });
      return;
    }

    const updated = await client.final_courses.update({
      where: { course_id },
      data: {
        course_code,
        course_name,
        school,
        lecture,
        tutorial,
        practical,
        credits,
        slot
      }
    });

    res.status(200).json({
      message: "Course updated successfully",
      course: updated
    });
  } catch (err) {
    console.error("Error in updateCourse:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};


export { coursesCheck, getAllCourses, getCourses, getMyCourses, getMyDoneCourses, getAllCourseAnnouncements, getAllCoursesQueries ,getAllAnnouncements, getAllAnnouncementQueries , createCourse, createPreFinalCourse};

// filter 
// school, branch, programm, slot , instructor, course_type

// data additon in db by admin in pre_final_courses table
// middlewares auth.ts 
// controllers 
