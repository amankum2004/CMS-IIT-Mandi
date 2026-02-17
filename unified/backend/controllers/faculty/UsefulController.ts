import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { generateToken } from '../../middlewares/faculty/auth';
import { client as prisma} from "../../src/db";


interface RequestCourseBody {
  courseCodes: string[];
  iid: string;
}

interface AcceptRejectStudentsBody {
  uids: string[];
}

interface LoginBody {
  iid: string;
  password: string;
}

interface CourseRequestResult {
  courseCode: string;
  action: 'deleted' | 'created' | 'skipped' | 'error';
  message: string;
  requestId?: string;
}

interface StudentProcessResult {
  uid: string;
  student_id?: string;
  course_id?: string;
  action: 'accepted' | 'rejected' | 'error';
  message: string;
  registrationId?: string;
}

async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export const requestCourse = async (req: Request<{}, {}, RequestCourseBody>, res: Response): Promise<void> => {
  const { courseCodes, iid } = req.body;
  
  try {
    const results: CourseRequestResult[] = [];
    
    const professor = await prisma.professors.findUnique({
      where: { iid: iid }
    });
    
    if (!professor) {
      res.status(404).json({
        success: false,
        error: 'Professor not found'
      });
      return;
    }
    
    console.log('Professor found:', professor);
    
    const chairperson = await prisma.chairperson.findFirst({
      where: { school: professor.school }
    });
    
    if (!chairperson) {
      res.status(404).json({
        success: false,
        error: `Chairperson not found for school: ${professor.school}`
      });
      return;
    }
    
    console.log('Chairperson found:', chairperson);
    const chairperson_id = chairperson.chairperson_id;
    
    for (let i = 0; i < courseCodes.length; i++) {
      const courseCode = courseCodes[i];
      
      const existingEntry = await prisma.prof_course_req.findFirst({
        where: {
          iid: iid,
          pre_final_course_id: courseCode
        }
      });
      
      if (existingEntry) {
        console.log("Entry exists, deleting:", existingEntry.request_id);
        
        await prisma.prof_course_req.delete({
          where: {
            request_id: existingEntry.request_id
          }
        });
        
        results.push({
          courseCode: courseCode,
          action: 'deleted',
          message: `Request for course ${courseCode} has been removed`
        });
        
      } else {
        console.log("Entry does not exist, creating for course:", courseCode);
        
        const preFinalCourse = await prisma.pre_final_courses.findFirst({
          where: {
            course_id: courseCode
          }
        });
        
        if (!preFinalCourse) {
          console.log(`Course ${courseCode} not found in pre_final_courses table`);
          results.push({
            courseCode: courseCode,
            action: 'skipped',
            message: `Course ${courseCode} not found in pre_final_courses table`
          });
          continue;
        }
        
        console.log('Pre-final course found:', preFinalCourse);
        const slot = preFinalCourse.slot;
        
        const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}-${iid.substr(-4)}`;
        console.log('Generated request ID:', requestId);
        
        const createData = {
          request_id: requestId,
          pre_final_course_id: courseCode,
          accept_reject: false,
          chairperson_id: chairperson_id,
          slot: slot,
          iid: iid
        };
        
        console.log('Data to be created:', createData);
        
        try {
          const newRequest = await prisma.prof_course_req.create({
            data: {
              request_id: requestId,
              pre_final_course_id: courseCode,
              accept_reject: false,
              chairperson_id: chairperson_id,
              slot: slot,
              iid: iid
            }
          });
          
          console.log('Successfully created request:', newRequest);
          
          results.push({
            courseCode: courseCode,
            action: 'created',
            message: `Request for course ${courseCode} has been created`,
            requestId: newRequest.request_id
          });
          
        } catch (createError: any) {
          console.error('Error creating request for course', courseCode, ':', createError);
          results.push({
            courseCode: courseCode,
            action: 'error',
            message: `Failed to create request for course ${courseCode}: ${createError.message}`
          });
        }
      }
    }
    
    console.log('Final results:', results);
    
    res.json({
      success: true,
      message: 'Course requests processed successfully',
      results: results
    });
    
  } catch (err: any) {
    console.error('Error processing course requests:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to process course requests.',
      details: err.message
    });
  }
};

export const accept_reject_students = async (req: Request<{}, {}, AcceptRejectStudentsBody>, res: Response): Promise<void> => {
  const { uids } = req.body;
  
  try {
    const results: StudentProcessResult[] = [];
    
    for (let i = 0; i < uids.length; i++) {
      const uid = uids[i];
      
      const student = await prisma.student_pre_registered.findUnique({
        where: {
          uid: uid
        }
      });
      
      if (!student) {
        results.push({
          uid: uid,
          action: 'error',
          message: `Pre-registration record not found for UID: ${uid}`
        });
        continue;
      }
      
      const student_id = student.student_id;
      const course_id = student.course_id;
      
      if (student.accept_reject == true) {
        await prisma.student_pre_registered.update({
          where: {
            uid: uid
          },
          data: {
            accept_reject: false
          }
        });
        
        await prisma.student_registered.deleteMany({
          where: {
            student_id: student_id,
            course_id: course_id
          }
        });
        
        results.push({
          uid: uid,
          student_id: student_id,
          course_id: course_id,
          action: 'rejected',
          message: `Registration reverted to pre-registration`
        });
        
      } else {
        await prisma.student_pre_registered.update({
          where: {
            uid: uid
          },
          data: {
            accept_reject: true
          }
        });
        
        const newRegistration = await prisma.student_registered.create({
          data: {
            student_id: student_id,
            course_id: course_id,
            reg_course_type: student.pre_reg_course_type,
            reg_course_mode: student.pre_reg_course_mode,
            uid: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}-${student_id.substr(-4)}`,
            status: 'R'
          }
        });
        
        results.push({
          uid: uid,
          student_id: student_id,
          course_id: course_id,
          action: 'accepted',
          message: `Student registration accepted`,
          registrationId: newRegistration.uid
        });
      }
    }
 
    res.json({
      success: true,
      message: 'Student registrations processed successfully',
      results: results
    });
    
  } catch (err: any) {
    console.error('Error processing student registrations:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to process student registrations.',
      details: err.message
    });
  }
};

export const login = async (req: Request<{}, {}, LoginBody>, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { iid, password } = req.body;
    
    if (!iid || !password) {
      res.status(400).json({ message: "Student ID and password are required" });
      return;
    }
    
    const corresponding = await prisma.professors.findUnique({
      where: {
        iid : iid
      }
    });
    
    if (!corresponding) {
      res.status(401).json({ message: "Invalid Instructor ID or password" });
      return;
    }
    
    const chk = await verifyPassword(password, corresponding.prof_passed);
    
    if (!chk) {
      res.status(401).json({ message: "Invalid student ID or password" });
      return;
    }
    
    const token = generateToken({
      iid: corresponding.iid,
      email: corresponding.prof_email
    });
    
    res.status(200).json({
      message: "Logged in successfully",
      token: token,
      student: {
        iid: corresponding.iid,
      },
    });
  } catch (e: any) {
    console.error("Login error:", e);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};

export const pre_final_courses = async (req: Request, res: Response): Promise<void> => {
  try {
    const courses = await prisma.pre_final_courses.findMany({
      orderBy: {
        course_name: 'asc'
      }
    });
    
    if (!courses || courses.length === 0) {
      res.status(404).json({
        success: false,
        message: 'No pre-final courses found'
      });
      return;
    }
    
    res.json({
      success: true,
      message: 'Pre-final courses retrieved successfully',
      count: courses.length,
      courses: courses
    });

  } catch (err: any) {
    console.error('Error fetching pre-final courses:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pre-final courses.',
      details: err.message
    });
  }
};

export const requested_courses = async (req: Request<{ iid: string }>, res: Response): Promise<void> => {
  try {
    const { iid } = req.params;

    const requested = await prisma.prof_course_req.findMany({
      where: { iid },
      select: {
        pre_final_course_id : true,
        accept_reject: true
      }
    });

    if (!requested || requested.length === 0) {
      res.status(404).json({
        success: false,
        message: `No course requests found for iid: ${iid}`
      });
      return;
    }

    const courseCodes = requested.map(r => r.pre_final_course_id);

    const courses = await prisma.pre_final_courses.findMany({
      where: {
        course_id: { in: courseCodes }
      },
      orderBy: {
        course_name: 'asc'
      },
      select: {
        course_id :true,
        course_code: true,
        course_name: true
      }
    });

    const courses_requested = courses.map(course => {
      const reqObj = requested.find(r => r.pre_final_course_id === course.course_id);
      return {
        ...course,
        accept_reject: reqObj ? reqObj.accept_reject : null
      };
    });

    res.json({
      success: true,
      count: courses_requested.length,
      courses_requested
    });

  } catch (err: any) {
    console.error('Error fetching requested courses:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch requested courses.',
      details: err.message
    });
  }
};

export const pre_registered_data = async (req: Request<{ iid: string }>, res: Response): Promise<void> => {
  try {
    const { iid } = req.params;
    
    const professorCourses = await prisma.prof_course.findMany({
      where: { iid },
      select: { course_id: true }
    });
    
    const courseIds = professorCourses.map(c => c.course_id);
    
    if (courseIds.length === 0) {
      res.status(404).json({
        success: false,
        message: `No courses found for professor with iid: ${iid}`
      });
      return;
    }

    const students_preregistered = await prisma.student_pre_registered.findMany({
      where: {
        course_id: { in: courseIds }
      },
      include: {
        student: true
      }
    });

    if (students_preregistered.length === 0) {
      res.status(404).json({
        success: false,
        message: `No pre-registered students found for professor with iid: ${iid}`
      });
      return;
    }

    const courseDetails = await prisma.final_courses.findMany({
      where: {
        course_id: { in: courseIds }
      },
      select: {
        course_id: true,
        course_name: true,
        course_code: true
      }
    });

    const courseMap = courseDetails.reduce((acc: Record<string, any>, course) => {
      acc[course.course_id] = course;
      return acc;
    }, {});

    const result = students_preregistered.map(item => ({
      ...item,
      course_name: courseMap[item.course_id]?.course_name || null,
      course_code: courseMap[item.course_id]?.course_code || null
    }));

    res.json({
      success: true,
      students_preregistered: result
    });

  } catch (err: any) {
    console.error('Error fetching requested students:', err);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch requested students.',
      details: err.message
    });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    res.status(200).json({
      success: true,
      message: "Logged out successfully"
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};