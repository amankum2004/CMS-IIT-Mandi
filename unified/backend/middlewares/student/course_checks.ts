import {Request, Response, NextFunction} from 'express'
import { AuthRequest } from './auth';
import metadata from '../../meta.json';
import {client} from '../../src/db';
/// IMPORTANT:
// the following are current assumptions (they can change dynamically in-function depending upon who requested it, but nvm here's a CHANGEABLE const)
const MAXCREDITPERSEM = metadata.max_credits_sem_default;
const MAX_HSS_DONE_B4_REG = metadata.HSS_rec_btech;


// MiddleWare
// 1. Done: Credit Check (checks credit of student if he can register/pre-resgiter or not?)
// 2. (idk about this one) HSS check (if a student has not taken hss yet, he/she can be recommended to take)
// 3. Done: HSS -> FE if 12 HSS's has been done. (but this is NOT implemented at the core yet because idk if its real or not?)
// 4. Done: if FE 12 Credits done, prevent FE registration.
// 5. Done: Done Course Code check (if not F grade)




export const checkCreditsPrereg = async (req:AuthRequest, res:Response, next:NextFunction)=>{

    //@ts-ignore
    const student_id = req.user.student_id;
    //@ts-ignore
    const uid = req.user.uid;
    try{
        // first we check if the student is ~~special~~
        var maxcredlimit = MAXCREDITPERSEM;
        const chk = await client.student_lesser_credits.findMany({
            where:{
                student_id:student_id
            }
        })
        if(chk.length>0){
            maxcredlimit = chk[0].max_credits; // agr ye special student hai to iski limits alg hongi (as defined in student_lesser_credits table) (dont blame me for that name btw)
        }
        const PreRegCourses = await client.student_pre_registered.findMany({
            where:{
                student_id:student_id
            },
            include:{
                course:true
            }
        })
        const preregCredits = PreRegCourses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        if(preregCredits>maxcredlimit){
            res.status(400).json({
                message: `Credit limit exceeded. Student has ${preregCredits} credits pre-registered so far. Max Credits allowed ${maxcredlimit}`
            });
            return;
        }
        next();
    }
    catch(error){
        console.log("Error in checkCreditsPreReg middleware:", error);
        res.status(500).json({ message: "Internal server error." });
    }
}

export const checkCreditsReg = async (req:AuthRequest, res:Response, next:NextFunction)=>{

    //@ts-ignore
    const student_id = req.user.student_id;
    //@ts-ignore
    const uid = req.user.uid;
    try{
        // first we check if the student is ~~special~~
        var maxcredlimit = MAXCREDITPERSEM;
        const chk = await client.student_lesser_credits.findMany({
            where:{
                student_id:student_id
            }
        })
        if(chk.length>0){
            maxcredlimit = chk[0].max_credits; 
        }
        const RegCourses = await client.student_registered.findMany({
            where:{
                student_id:student_id
            },
            include:{
                course:true
            }
        })
        const regCredits = RegCourses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        if(regCredits>maxcredlimit){
            res.status(400).json({
                message: `Credit limit exceeded. Student has ${regCredits} credits registered so far.  Max Credits allowed ${maxcredlimit}`
            });
            return;
        }
        next();
    }
    catch(error){
        console.log("Error in checkCreditsReg middleware:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};
// used when a course is registered/pre-registered by a student hence course_id query params mein hogi (assumed)
// HHS -> FE if >12 credits done
export const CheckHSSCredits = async (req:AuthRequest, res:Response, next:NextFunction)=>{
    try{

        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        // first student ke done courses mein se HSS courses ka check krenge
        const done_hss_courses = await client.student_done_courses.findMany({
            where:{
                student_id:student_id,
                done_as_course_type: "HSS",
            },
            include:{
                course: true
            }
        });
        const doneHSSCredits = done_hss_courses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        if(doneHSSCredits>=MAX_HSS_DONE_B4_REG){
            req.body.done_hss = true; // this will be checked in endpoint logic (i hope) (no its not because we CANT change reg type)
            next();
        }
        else{
            req.body.done_hss = false;
            next();
        }
    } catch (error) {
        console.log("Error in checkCreditsHSS middleware:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};  


// used to check if the chosen course is already done by the student or not? temporary Reliance on the fact that course_code same rehta ;(
export const DoneCheck = async (req:AuthRequest, res:Response, next:NextFunction)=>{
    try{

        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const course_id = req.params.course_id;
        //@ts-ignore
        const currCourse = await client.final_courses.findUnique({
            where:{
                course_id:course_id
            }
        })
        if(!currCourse){
            console.log("Stupid reuquest from Client");
            res.status(200).json({ message: "Cannot find the Course yall requested btw" });
            return
        }
        const done_courses = await client.student_done_courses.findMany({
            where:{
                student_id:student_id,
            },
            include:{
                course:true
            }
        });
        const chk = done_courses.find(record => record.course.course_code===currCourse?.course_code && record.grade!='F') // agar ye course_code wala krr rakha aur woh usme fail na ho (shit logic ik)
        if(chk){
            res.status(200).json({message:"User tried to Register for an already done (passed) course, kindly contact admin"})
            return;
        }
        next();
    }
    catch (error){
        console.log("Error in DoneCheck middleware:", error);
        res.status(500).json({ message: "Internal server error." });
    }
}


// used to prevent More FE registration than needed 
export const PreventFEReg = async (req:AuthRequest, res:Response, next:NextFunction)=>{
    try{

        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const course_id = req.params.course_id;
        var FeCreds = 0;
        const studBranch = await client.students.findUnique({
            where:{
                student_id:student_id
            },
            select:{
                branch:true
            }
        });
        if(!studBranch){
            res.status(200).json({"message":"Cannot find student's branch"});
            return;
        }
        const validBranches = Object.keys(metadata.branches) as Array<keyof typeof metadata.branches>;
        const branch = studBranch.branch;
        if (!validBranches.includes(branch as keyof typeof metadata.branches)) {
        res.status(200).json({ message: "Invalid or unknown branch" });
        return;
        }
        const typedBranch = branch as keyof typeof metadata.branches;
        const fe_limit_for_this_student = metadata.total_required_credits - metadata.branches[typedBranch].DC - metadata.branches[typedBranch].DE;
        const done_fe_courses = await client.student_done_courses.findMany({
            where:{
                student_id:student_id,
                done_as_course_type: "FE",
            },
            include:{
                course: true
            }
        });
        FeCreds += done_fe_courses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        const Reg_fe_Courses = await client.student_registered.findMany({
            where:{
                student_id:student_id,
                reg_course_type:"FE"
            },
            include:{
                course:true
            }
        });
        FeCreds += Reg_fe_Courses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        if(FeCreds>fe_limit_for_this_student){
            res.status(200).json({message:`Cant register as more than ${fe_limit_for_this_student} cannot be done. Already ${FeCreds} credits of FE have been done`});
            return;
        }
        else{
            next();
        }

    } catch (error){
        console.log("Error in PreventFE middleware:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};


export const PreventFEPreReg = async (req:AuthRequest, res:Response, next:NextFunction)=>{
    try{
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const course_id = req.params.course_id;
        var FeCreds = 0;
        const studBranch = await client.students.findUnique({
            where:{
                student_id:student_id
            },
            select:{
                branch:true
            }
        });
        if(!studBranch){
            res.status(200).json({"message":"Cannot find student's branch"});
            return;
        }
        const validBranches = Object.keys(metadata.branches) as Array<keyof typeof metadata.branches>;
        const branch = studBranch.branch;
        if (!validBranches.includes(branch as keyof typeof metadata.branches)) {
        res.status(200).json({ message: "Invalid or unknown branch" });
        return;
        }
        const typedBranch = branch as keyof typeof metadata.branches;
        const fe_limit_for_this_student = metadata.total_required_credits - metadata.branches[typedBranch].DC - metadata.branches[typedBranch].DE;
        const done_fe_courses = await client.student_done_courses.findMany({
            where:{
                student_id:student_id,
                done_as_course_type: "FE",
            },
            include:{
                course: true
            }
        });
        FeCreds += done_fe_courses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        const PreReg_fe_Courses = await client.student_pre_registered.findMany({
            where:{
                student_id:student_id,
                pre_reg_course_type:"FE"
            },
            include:{
                course:true
            }
        });
        FeCreds += PreReg_fe_Courses.reduce((sum:any, record:any)=>{
            return sum + (record.course?.credits || 0);
        },0);
        if(FeCreds>fe_limit_for_this_student){
            res.status(200).json({message:`Cant pre-register as more than ${fe_limit_for_this_student} cannot be done. Already ${FeCreds} credits of FE have been done`});
            return;
        }
        else{
            next();
        }

    } catch (error){
        console.log("Error in PreventFE middleware:", error);
        res.status(500).json({ message: "Internal server error." });
    }
};

// to check if already pre-registered in this slot or not?
export const CheckSlotPreReg = async (req:AuthRequest, res:Response, next:NextFunction)=>{
    try{
  
        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const currCourse = await client.final_courses.findUnique({
            where:{
                course_id:course_id
            }
        });
        if(!currCourse){
            res.status(200).json({message:"No such course found!"});
            return
        }   
        if(currCourse?.slot=='N'){ // lets assume ki NoSlot mein unique constraint is not there
            next();
        }
        
        const stud_pre_reg = await client.student_pre_registered.findMany({
            where:{
                student_id:student_id,
            },
            include:{
                course:true
            }
        });
        const chk = stud_pre_reg.find(record => record.course.slot===currCourse?.slot) // if same slot or not?
        if(chk){
            res.status(200).json({message:"User tried to Pre-Register for a course in a slot where he/she has already chosen a course, kindly contact admin"})
            return
        }
        next();
    } catch(e){
        console.log("Error in CheckSlotPreReg middleware:", e);
        res.status(500).json({ message: "Internal server error." });   
        return
    }
}


export const CheckSlotReg = async (req:AuthRequest, res:Response, next:NextFunction)=>{
    try{
        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const currCourse = await client.final_courses.findUnique({
            where:{
                course_id:course_id
            }
        });
        if(!currCourse){
            res.status(200).json({message:"No such course found!"});
            return
        }   
        if(currCourse?.slot=='N'){ // lets assume ki NoSlot mein unique constraint is not there
            next();
        }
        
        const stud_reg = await client.student_registered.findMany({
            where:{
                student_id:student_id,
            },
            include:{
                course:true
            }
        });
        const chk = stud_reg.find(record => record.course.slot===currCourse?.slot) // if same slot or not?
        if(chk){
            res.status(200).json({message:"User tried to Register for a course in a slot where he/she has already chosen a course, kindly contact admin"})
            return
        }
        next();
    } catch(e){
        console.log("Error in CheckSlotReg middleware:", e);
        res.status(500).json({ message: "Internal server error." });  

    }
}


// prevent re-registration of a course if its already in student_reg or rejected in student_pre_reg
export const preventReReg = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{    

        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const regCheck = await client.student_registered.findMany({
            where:{
                course_id:course_id,
                student_id:student_id
            }
        });
        const rejectedCheck = await client.student_pre_registered.findMany({
            where:{
                student_id:student_id,
                course_id:course_id,
            }
        });
        if(rejectedCheck.length==0 && regCheck.length==0){ // not preregistered and not yet-registered (still allowed)
            next();
            return;
        }
        if(regCheck.length==0 && rejectedCheck[0].accept_reject===true){ // preregistered but allowed, and not yet registered
            next();
            return;
        }
        res.status(200).json({"message":"Cannot Register for this course, either not allowed or already registered"});
        return;
    } catch (e){
        console.log("Error in preventReReg middleware:", e);
        res.status(500).json({ message: "Internal server error." });  
    }
};

// prevent re- pregistration of a course
export const preventRePreReg = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{    
        const course_id = req.params.course_id;
        //@ts-ignore
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.uid;
        const regCheck = await client.student_pre_registered.findMany({
            where:{
                course_id:course_id,
                student_id:student_id
            }
        });
        if(regCheck.length==0){ // not preregistered 
            next();
            return;
        }
        res.status(200).json({"message":"Cannot Pre-Register for this course, either not allowed or already pre-registered"});
        return;
    } catch (e){
        console.log("Error in preventRePreReg middleware:", e);
        res.status(500).json({ message: "Internal server error." });  
    }
};