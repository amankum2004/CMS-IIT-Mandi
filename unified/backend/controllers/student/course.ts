// Here we will write the core logic for querying the DB tables for course-related interaction with student 
import { Request, Response, NextFunction } from "express";
import {v4 as uuid} from 'uuid'
import { AuthRequest } from "../../middlewares/student/auth";
import {client} from '../../src/db';



export const getSlotWiseAllowedPreRegCourses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    //@ts-ignore
    const student_id = req.user.student_id;
    //@ts-ignore
    const uid = req.user.user_uid;
    if (typeof student_id !== "string") {
      res.status(400).json({ message: "student_id is required and must be a string" });
      return;
    }
    const rejected = await client.student_pre_registered.findMany({
      where: {
        student_id,
        accept_reject: false,
      },
      select: { course_id: true }
    });
    const rejectedIds = rejected.map(function (item): string {
        return item.course_id;
      });
    const courses = await client.final_courses.findMany({
      where: {
        course_id: { notIn: rejectedIds }
      },
      select: {
        course_id: true,
        course_code: true,
        course_name: true,
        slot: true,
        credits: true
      },
      orderBy: {
        slot: 'asc'
      }
    });
    const grouped: Record<string, typeof courses> = {};
    for (const course of courses) {
      const s = course.slot;
      if (!grouped[s]) grouped[s] = [];
      grouped[s].push(course);
    }
    res.status(200).json({ groupedCourses: grouped });

  } catch (error) {
    console.log("Error fetching courses:", error);
    res.status(500).json({ message: "Server error fetching AllowedPreRegcourses." });
  }
};

export const getSlotWiseAllowedRegCourses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    //@ts-ignore
    const student_id = req.user.student_id;
    const uid = req.user?.user_uid;
    if (typeof student_id !== "string") {
      res.status(400).json({ message: "student_id is required and must be a string" });
      return;
    }
    var rejectedIds:string[] = [];
    const courses = await client.final_courses.findMany({
      where: {
        course_id: { notIn: rejectedIds }
      },
      select: {
        course_id: true,
        course_code: true,
        course_name: true,
        slot: true,
        credits: true
      },
      orderBy: {
        slot: 'asc'
      }
    });
    const grouped: Record<string, typeof courses> = {};
    for (const course of courses) {
      const s = course.slot;
      if (!grouped[s]) grouped[s] = [];
      grouped[s].push(course);
    }
    res.status(200).json({ groupedCourses: grouped });

  } catch (error) {
    console.log("Error fetching courses:", error);
    res.status(500).json({ message: "Server error fetching AllowedRegcourses." });
  }
};

export const getSlotWisePreRegCourses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
    if (typeof student_id !== "string") {
      res.status(400).json({ message: "student_id is required and must be a string" });
      return;
    }
    const reg = await client.student_pre_registered.findMany({
      where: {
        student_id,
        accept_reject: true,
      },
      include:{
        course:true
      }
    });
    const regcourses = reg.map(item => item.course);
    const grouped: Record<string, typeof regcourses> = {};
    for (const course of regcourses) {
      const s = course.slot;
      if (!grouped[s]) grouped[s] = [];
      grouped[s].push(course);
    }
    res.status(200).json({ groupedCourses: grouped });

  } catch (error) {
    console.log("Error fetching courses:", error);
    res.status(500).json({ message: "Server error fetching PreRegcourses." });
  }
};



export const getSlotWiseRegCourses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
    if (typeof student_id !== "string") {
      res.status(400).json({ message: "student_id is required and must be a string" });
      return;
    }
    const reg = await client.student_registered.findMany({
      where: {
        student_id,
      },
      include:{
        course:true
      }
    });
    const regcourses = reg.map(item => item.course);

    const grouped: Record<string, typeof regcourses> = {};
    for (const course of regcourses) {
      const s = course.slot;
      if (!grouped[s]) grouped[s] = [];
      grouped[s].push(course);
    }
    res.status(200).json({ groupedCourses: grouped });

  } catch (error) {
    console.log("Error fetching courses:", error);
    res.status(500).json({ message: "Server error fetching Regcourses." });
  }
};



export const getDoneCoursesForStudent = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        if (typeof student_id !== "string") {
          res.status(400).json({ message: "student_id is required and must be a string" });
          return;
        }
        const done_courses = await client.student_done_courses.findMany({
            where:{
                student_id:student_id
            },
            include:{
                course:true
            }
        });
        res.status(200).json({courses:done_courses});
    } catch (e){
        console.log("error in getDoneCoursesForStudent ", e);
        res.status(500);
    }
};


export const getPreRegCoursesForStudent = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    try{
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        if (typeof student_id !== "string") {
          res.status(400).json({ message: "student_id is required and must be a string" });
          return;
        }
        const preregcourses = await client.student_pre_registered.findMany({
            where:{
                student_id:student_id
            },
            include:{
                course:true
            }
        });
         res.status(200).json({courses:preregcourses});
    } catch (e){
        console.log("error in getPreRegCoursesForStudent ", e);
        res.status(500);
    }
};


export const getRegCoursesForStudent = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    try{
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        if (typeof student_id !== "string") {
          res.status(400).json({ message: "student_id is required and must be a string" });
          return;
        }
        const regcourses = await client.student_registered.findMany({
            where:{
                student_id:student_id
            },
            include:{
                course:true
            }
        });
         res.status(200).json({courses:regcourses});
    } catch (e){
        console.log("error in getRegCoursesForStudent ", e);
        res.status(500);
    }
};






 
// this and below's functions assume that checks have been done well by the not-so-middle ware
export const preRegisterForCourse = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{
        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        if (typeof student_id !== "string") {
          res.status(400).json({ message: "student_id is required and must be a string" });
          return;
        }
        const {course_mode, course_type} = req.body;
        const courses = await client.course_helper.findMany({
            where:{
                course_id:course_id
            }
        });
        if(courses.length==0){
          res.status(200).json({"message":"No such course found"});
          return
        }
        const upd = await client.student_pre_registered.create({
            data:{
                uid:uuid(),
                student_id:student_id,
                course_id:course_id,
                pre_reg_course_type:course_type,
                pre_reg_course_mode:course_mode,
                accept_reject:true // lets be optimistic for now
            }
        });
         res.status(200).json({message:"Success!"});
         return;

    } catch(e) {
        console.log("Error in preRegisterForCourse ",  e);
        res.status(500);
    }
};

export const registerForCourse = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{
        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        if (typeof student_id !== "string") {
          res.status(400).json({ message: "student_id is required and must be a string" });
          return;
        }
        const {course_mode} = req.body;
        const courses = await client.course_helper.findMany({
            where:{
                course_id:course_id
            }
        });
        if(courses.length==0){
          res.status(200).json({"message":"No such course found"});
          return
        }
        const upd = await client.student_registered.create({
            data:{
                uid:uuid(),
                student_id:student_id,
                course_id:course_id,
                reg_course_type:courses[0].course_type,
                reg_course_mode:course_mode,
                status:"PE"
            }
        });
         res.status(200).json({message:"Success!"});

    } catch(e) {
        console.log("Error in RegisterForCourse ",  e);
        res.status(500);
    }
};


export const deRegisterForCourse = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const course_id = req.params.course_id;
      //@ts-ignore
      const student_id = req.user.student_id;
      //@ts-ignore
      const uid = req.user.uid;
    if (!student_id || typeof student_id !== "string") {
      res.status(400).json({ message: "student_id is required and must be a string" });
      return;
    }
    const exists = await client.student_registered.findFirst({
      where: {
        student_id: student_id,
        course_id: course_id
      }
    });
    if (!exists) {
      res.status(404).json({ message: "Registration not found for this student and course." });
      return;
    }
    await client.student_registered.delete({
      where: {
        uid: exists.uid
      }
    });
    res.status(200).json({ message: "Deregistration successful." });
  } catch (e) {
    console.log("Error in deRegisterForCourse ", e);
    res.status(500).json({ message: "Internal server error." });
  }
};


export const dePreRegisterForCourse = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const course_id = req.params.course_id;
    //@ts-ignore
    const student_id = req.user.student_id;
    //@ts-ignore
    const uid = req.user.uid;
    if (!student_id || typeof student_id !== "string") {
      res.status(400).json({ message: "student_id is required and must be a string" });
      return;
    }
    const exists = await client.student_pre_registered.findFirst({
      where: {
        student_id: student_id,
        course_id: course_id
      }
    });
    if (exists===null) {
      res.status(404).json({ message: "Pre-Registration not found for this student and course." });
      return;
    }
    await client.student_pre_registered.delete({
      where: {
        uid: exists.uid
      }
    });
    res.status(200).json({ message: "DePreregistration successful." });
  } catch (e) {
    console.log("Error in dePreRegisterForCourse ", e);
    res.status(500).json({ message: "Internal server error." });
  }
};