// For checking if the role of accessing person is what should be there or not?
// we are assuming that User.uid is also sent in request
import {Request, Response, NextFunction} from 'express'
import { AuthRequest } from './auth';
import {client} from '../../src/db';


export const checkAdmin = async (req:Request,res:Response,next:NextFunction):Promise<void>=>{
    try{
        const {uid} = req.body;
        const user = await client.users.findUnique({
            where:{
                uid:uid
            }
        })
        if(!user){
            res.status(401).json({"message":"Unauthenticated Access"});
            return
        }
        if(user?.role=='admin'){
            /// One more check here could be that Student Table also stores UserID for him, 
            // so maybe check if this user is actually a student more robustly from that
            next();
        }
        else{
            res.status(401).json({"message":"Unauthenticated Access"});
            return
        }
    } catch (e){
        console.log("[SEVERE] error in Checking Admin ", e)
        res.status(500);
        return
    }
};


export const checkStudent = async (req:AuthRequest, res:Response, next:NextFunction):Promise<void>=>{
    try{
        //@ts-ignore
        // const parsedResponse = studentBodySchema.safeParse(req.user)
        // if (!parsedResponse.success) {
        //     res.status(411).json({
        //         message: "Incorrect inputs"
        //     });
        //     return
        // }
        const student_id = req.user.student_id;
        //@ts-ignore
        const uid = req.user.user_uid;
        if(!student_id){ 
            res.status(401).json({"message":"Unauthenticated Access, Clear Cookies if you are actual Student"})
            return
        }
        const user = await client.users.findUnique({
            where:{
                uid:uid
            }
        })
        if(!user){
            res.status(401).json({"message":"Unauthenticated Access"});
            return
        }
        if(user?.role=='student'){
            /// One more check here could be that Student Table also stores UserID for him, 
            // so maybe check if this user is actually a student more robustly from that
            next();
        }
        else{
            res.status(401).json({"message":"Unauthenticated Access"});
            return
        }
    } catch (e){
        console.log("[SEVERE] error in Checking Student ", e)
        res.status(500);
        return
    }
};

export const checkStudentQP = async (req:Request, res:Response, next:NextFunction):Promise<void>=>{
    try{
        const student_id = req.query.student_id;
        const uid  = req.query.uid;
        if(!student_id){ 
            res.status(401).json({"message":"Unauthenticated Access, Clear Cookies if you are actual Student"})
            return
        }
        if(!uid){
           res.status(401).json({"message":"Unauthenticated Access, Clear Cookies if you are actual Student"})
            return
        }
        const user = await client.users.findUnique({
            where:{
                //@ts-ignore
                uid:uid
            }
        })
        if(!user){
            res.status(401).json({"message":"Unauthenticated Access"});
            return
        }
        if(user?.role=='student'){
            /// One more check here could be that Student Table also stores UserID for him, 
            // so maybe check if this user is actually a student more robustly from that
            next();
        }
        else{
            res.status(401).json({"message":"Unauthenticated Access"});
            return
        }
    } catch (e){
        console.log("[SEVERE] error in Checking Student ", e)
        res.status(500);
        return
    }
};