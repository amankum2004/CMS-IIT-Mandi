import { Request, Response } from "express";
import { client } from "../../src/db";
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcryptjs';

const SALT = 4;
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(SALT);
  return bcrypt.hash(password, salt);
}
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}


// ASSUME FOR NOW THESE FUNCTIONALITIES ARE IN COURSE-SERVICE, ALTHOUGHT THEY SHOULD BE IN FACULTY SERVICE

export async function createProfessor(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { prof_name, prof_email, prof_passed, school } = req.body;
    if (!prof_name || !prof_email || !prof_passed || !school) {
      res.status(400).json({
        message: "All fields are required: prof_name, prof_email, prof_passed, school"
      });
      return;
    }
    // we are assuming ki email unique hogi
    const existingProf = await client.professors.findUnique({
      where: { prof_email }
    });
    if (existingProf) {
      res.status(409).json({ message: "Professor with this email already exists" });
      return;
    }
    const pwd = await hashPassword(prof_passed);
    const newProfessor = await client.professors.create({
      data: {
        iid: uuidv4(),
        prof_name,
        prof_email,
        prof_passed:pwd,
        school,
      }
    });
    res.status(201).json({
      message: "Professor created successfully",
      professor: newProfessor
    });
  } catch (error) {
    console.error("Error creating professor:", error);
    res.status(500).json({ message: "Server error: unable to create professor" });
  }
}



export async function searchProfessorByEmail(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { prof_email } = req.body;

    if (!prof_email) {
      res.status(400).json({ message: "prof_email is required" });
      return;
    }

    const professor = await client.professors.findUnique({
      where: { prof_email }
    });

    if (!professor) {
      res.status(404).json({ message: "Professor not found" });
      return;
    }

    res.status(200).json({ professor });
  } catch (error) {
    console.error("Error searching professor:", error);
    res.status(500).json({ message: "Server error: unable to search professor" });
  }
}
export async function getProfessorById(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { iid } = req.body;

    if (!iid) {
      res.status(400).json({ message: "iid is required" });
      return;
    }

    const professor = await client.professors.findUnique({
      where: { iid }
    });

    if (!professor) {
      res.status(404).json({ message: "Professor not found" });
      return;
    }

    res.status(200).json({ professor });
  } catch (error) {
    console.error("Error fetching professor:", error);
    res.status(500).json({ message: "Server error: unable to fetch professor" });
  }
}

export async function updateProfessor(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { iid, prof_name, prof_email, prof_passed, school } = req.body;

    if (!iid) {
      res.status(400).json({ message: "iid is required" });
      return;
    }
    // Check if professor exists
    const existingProf = await client.professors.findUnique({
      where: { iid }
    });
    if (!existingProf) {
      res.status(404).json({ message: "Professor not found" });
      return;
    }
    // If email is being changed, check if new email already exists
    if (prof_email && prof_email !== existingProf.prof_email) {
      const emailExists = await client.professors.findUnique({
        where: { prof_email }
      });
      if (emailExists) {
        res.status(409).json({ message: "Email already exists for another professor" });
        return;
      }
    }
    let pwd;
    if(prof_passed){
      pwd = await hashPassword(prof_passed);
    }

    const updatedProfessor = await client.professors.update({
      where: { iid },
      data: {
        prof_name: prof_name || existingProf.prof_name,
        prof_email: pwd || existingProf.prof_email,
        prof_passed: prof_passed || existingProf.prof_passed,
        school: school || existingProf.school,
      }
    });
    res.status(200).json({
      message: "Professor updated successfully",
      professor: updatedProfessor
    });
  } catch (error) {
    console.error("Error updating professor:", error);
    res.status(500).json({ message: "Server error: unable to update professor" });
  }
}
