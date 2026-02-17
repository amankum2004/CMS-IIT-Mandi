import { Request, Response, NextFunction } from "express"
import {v4 as uuid} from 'uuid';
import * as bcrypt from 'bcryptjs';
import { AuthRequest, generateToken } from "../../middlewares/student/auth"; // adjust path as needed
import {client} from '../../src/db';


const SALT = 4;
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(SALT);
  return bcrypt.hash(password, salt);
}
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Create and Update of Student is to be done only by admin, so we have middleware to check that
// All request body is currently assuming having `student_id` and `uid` although here only the first one is used

export const getStudentDetails = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    try{
        //@ts-ignore
        const student_id = req.user.student_id;
        const stud = await client.students.findUnique({
            where:{
                //@ts-ignore
                student_id:student_id
            }
        });
        const returnstud = {
            student_id:stud?.student_id,
            name:stud?.student_name,
            branch:stud?.branch,
            batch:stud?.batch,
            program:stud?.program,
            school:stud?.school
        }
        res.status(200).json(returnstud);
        return
    } catch (e){
        console.error("wrong API Request or internal server error in getStudentDetails ", e);
        res.status(500);
    }
}
export const getStudentDetailsAdmin = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    try{
        //@ts-ignore
        const student_id = req.body.student_id;
        const stud = await client.students.findUnique({
            where:{
                //@ts-ignore
                student_id:student_id
            }
        });
        const returnstud = {
            student_id:stud?.student_id,
            name:stud?.student_name,
            branch:stud?.branch,
            batch:stud?.batch,
            program:stud?.program,
            school:stud?.school
        }
        res.status(200).json(returnstud);
        return
    } catch (e){
        console.error("wrong API Request or internal server error in getStudentDetails ", e);
        res.status(500);
    }
}
// while creation admin sets a deafault password
export const createNewStudent = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    // here we assume that student details (almost all) are sent via reqeust
    try{
        const { student_id,name, branch, batch, program, school, defaultpassword, email} = req.body;
        const pwd = await hashPassword(defaultpassword);
        const studUser = await client.users.create({
            data:{
                uid: uuid(),
                email:email,
                role:"student"
            }
        })
        const newstud = await client.students.create({
            data:{
                student_id:student_id,
                student_name:name,
                branch:branch,
                batch:batch,
                program:program,
                school:school,
                ldap_passwd:pwd,
                user_uid:studUser.uid
            }
        });
        const { ldap_passwd, ...studentDataWithoutPassword } = newstud; 
        res.status(200).json({
            "message": "Student Created Successfully",
            "Student": studentDataWithoutPassword,
            "User": studUser 
        });
    }
    catch(e){
        console.error("wrong API Request or internal server error in createStudents ", e);
        res.status(500);
    }
};


// update student (password only) -- accessible via student also
export const updateStudentPass = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{
        const {oldPassword, newPassword} = req.body;
        const student_id = req.user?.student_id;
        const student = await client.students.findUnique({
            where:{
                //@ts-ignore
                student_id:student_id
            }
        });
        if(!student){
            res.status(200).json({"message":"Wrong Student ID, no such student"});
            return
        }
        const chk = await verifyPassword(oldPassword, student.ldap_passwd);
        if(chk){
            const newhash = await hashPassword(newPassword);
            const updStudent = await client.students.update({
                where:{
                    //@ts-ignore
                    student_id:student_id
                },
                data:{
                    ldap_passwd:newhash
                }
            });
            if(updStudent){
                res.status(200).json({"message":"Student Password Updated Successfully", "Student":updStudent});
            }
        } else{
            res.status(200).json({"message":"Wrong Password"});
            return
        }

    } catch (e){
        console.error("wrong API Request or internal server error in updateStudentPass ", e);
        res.status(500);
    }
};

// More general update, done only by Admin (needs all data to be sent btw)
export const UpdateStudent = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    // here we assume that student details (almost all) are sent via reqeust
    try{
        const {student_id,name, branch, batch, program, school, defaultpassword} = req.body;
        const pwd = await hashPassword(defaultpassword);
        const newstud = await client.students.update({
            where:{
                student_id:student_id
            },
            data:{
                student_name:name,
                branch:branch,
                batch:batch,
                program:program,
                school:school,
                ldap_passwd:pwd
            }
        });
        if(newstud){
            res.status(200).json({"message":"Student Created Successfully", "Student":newstud });
        }
    }
    catch(e){
        console.error("wrong API Request or internal server error in createStudents ", e);
        res.status(500);
    }
};


// currently there mught be no need to delete a student ig



// old login
// export const login = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
//     try{
//         const {student_id, password} = req.body;
//         const corresponding = await client.students.findUnique({
//             where:{
//                 student_id:student_id
//             }
//         });
//         if(!corresponding){
//             res.status(401).json({"message":"Unauthenticated Access"});
//             return
//         };
//         const chk = await verifyPassword(password, corresponding.ldap_passwd);
//         const usr = await client.users.findUnique({
//             where:{
//                 uid:corresponding.user_uid
//             }
//         });
//         if(!usr){
//             res.status(401).json({"message":"Unauthenticated Access"});
//             return
//         };
//         if(chk){
//             res.status(200).json({"message":"Logged in Successfully", "Student":corresponding, "User":usr})
//             return;
//         }
//         else{
//             res.status(401).json({"message":"Error Logging-in"});
//         }
//     } catch(e){
//         console.error("wrong API Request or internal server error in Login ", e);
//         res.status(500);
//         return;
//     }
// }

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { student_id, password } = req.body;

    // Validate input
    if (!student_id || !password) {
      res.status(400).json({ message: "Student ID and password are required" });
      return;
    }

    // Find student
    const corresponding = await client.students.findUnique({
      where: {
        student_id: student_id
      }
    });

    if (!corresponding) {
      res.status(401).json({ message: "Invalid student ID or password" });
      return;
    }

    // Verify password
    const chk = await verifyPassword(password, corresponding.ldap_passwd);
    
    if (!chk) {
      res.status(401).json({ message: "Invalid student ID or password" });
      return;
    }

    // Get user details
    const usr = await client.users.findUnique({
      where: {
        uid: corresponding.user_uid
      }
    });

    if (!usr) {
      res.status(401).json({ message: "User account not found" });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      student_id: corresponding.student_id,
      user_uid: usr.uid,
      email: usr.email
    });

    // Return success response with token
    res.status(200).json({
      message: "Logged in successfully",
      token: token,
      student: {
        student_id: corresponding.student_id,
        // Add other safe student fields you want to expose
      },
      user: {
        uid: usr.uid,
        email: usr.email,
        // Add other safe user fields you want to expose
      }
    });

  } catch (e) {
    console.error("Login error:", e);
    res.status(500).json({ message: "Internal server error" });
    return;
  }
};


export const loginAsAdmin = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
  const {uid} = req.body;
    if (!uid) {
      res.status(400).json({ message: "User ID is required" });
      return;
    }
    const usr = await client.users.findUnique({
      where: {
        uid: uid
      }
    });
    if (!usr) {
      res.status(401).json({ message: "User account not found" });
      return;
    }
    res.status(200).json({
      message: "Logged in successfully",
      user: {
        uid:uid
      }
    });

};


