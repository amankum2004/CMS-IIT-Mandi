import  express, {Response, Request}  from "express";
import CourseRouter from '../routes/student/courses';
import StudentRouter from '../routes/student/student';
import StateRouter from '../routes/state';
import courseRoutes from '../routes/course/courseRoutes';
import courseHelperroutes from '../routes/course/coursehelperRoutes';
import courseFacultyroutes from '../routes/course/courseFaculty';
import tempFacultyRoutes from '../routes/faculty/faculty';
import usefulRoutes from '../routes/faculty/UsefulRoutes';
import cors from 'cors';
import dotenv from 'dotenv';
const result = dotenv.config();
if (result.error) {
  console.warn('Warning: .env file not found or could not be parsed');
}
const requiredEnvVars = ['POSTGRES_DATABASE_URL'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
  console.error('Please check your .env file');
  process.exit(1);
}

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  console.log(`[APP] Incoming Request: ${req.method} ${req.url} - Body: ${JSON.stringify(req.body)}`);
  next();
});
// Test route (for faculty)
app.get("/api", (req, res) => {
  res.send("Faculty Backend running!");
});


// faculty routes
app.use("/api/faculty_service", usefulRoutes);
// for prof (used by admin)
app.use("/professor", tempFacultyRoutes);

// student services
app.use('/', CourseRouter);
app.use('/', StudentRouter);


//for state
app.use('/sys', StateRouter);


// for course service
app.use("/",courseRoutes);
app.use("/spec", courseHelperroutes);
app.use("/", courseFacultyroutes);



app.get('/',(req:Request,res:Response)=>{
    res.json({"Message":"This is the API Endpoint of CMS Service."});
});
export default app;




















// plans for this service (abstract)
// --/get_courses/current
//     - Get
//         (get a list of  allowed courses from all_courses table)

// --/get_courses/done
//     - Get
//         (get a list of  done courses from studentDonecourses table)

// --/get_course/prereg
//     - Get 
//         ( get a slot-wise json of allowed courses with rejected ones and done ones filtered already) 


// --/prereg/<course_id>
//     -Get
//         (gets the pre-registered course by that student with live status)
//     -Post
//         (request with courses json from a specific slot (with selected course marked) to update the DB after checks(*) performed)
// (the above selection from a slot can be done and undone multiple times, each time checks(*) are done, DB updated)

// --/get_course/reg
//     - Get 
//         ( get a slot-wise json of allowed (finalised after pre-reg) courses with rejected ones(**) and done ones filtered already)

// --/reg/<course_id>
//     -Get
//         (gets the registered course by that student)
//     -Post
//         (request with courses json from a specific slot (with selected course marked) to update the DB after checks performed)
// (the above selection from a slot can be done and undone multiple times, each time checks(*) are done, DB updated)

// More stuff apart from Routes:
// 1. Automatic mail to student whenever he/she is rejected from a course, 
// , run script to push request to mailing_queue that publishes mail via SMTP server and de-register the student off of studentPreregtable and 
// studentRegCourses(**) table.
// 2. Frontend logic of calculating progress of done and verified registered credits is to separately implemented via multiple backend requests.

// (*)Checks -- Credit limit check, Course capacity check, slot check, HSS check (send alert during final registration in-case not enough HSS)
// (**) may be optional as teacher may allow a student later-on on much request
// (***)
// --/<route_for_specific-course> (By course team)
// (Shows instructor, slot, more info,etc)