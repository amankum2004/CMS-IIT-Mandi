import {client} from '../src/db';
import { Request, Response } from 'express';
import { $Enums } from '@prisma/client';
// for now im putting system state fetch in student service as it will be needed almost always
export async function getState(req:Request, res:Response):Promise<void>{
  try {
    const state = await client.state.findFirst();
    if (!state) {
      // if there is no state it puts the state to be 
      const created = await  client.state.create({
        data: { sysState: $Enums.StateType.COURSE_FINALIZATION },
      });
      res.json({created});
      return;
    }
    res.json(state);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch state" });
  }
};


// Note for frontend guy (hopefully not me):
//        States allowed = COURSE_FINALIZATION, PRE_REGISTRATION,REGISTRATION 
export async function changeState(req: Request, res: Response): Promise<void> {
  try {
    const { newstate } = req.body;
    if (!Object.values($Enums.StateType).includes(newstate)) {
      res.status(400).json({ error: "Invalid state value." });
      return;
    }
    let current = await client.state.findFirst();
    if (!current) {
      current = await client.state.create({
        data: { sysState: newstate },
      });
      res.json(current);
      return;
    }
    const updated = await client.state.update({
      where: { id: current.id },
      data: { sysState: newstate },
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to update the state." });
  }
}