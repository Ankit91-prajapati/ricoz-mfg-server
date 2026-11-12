import { Request, Response, Router } from "express";
import mongoose from "mongoose";
import userAuth from "../middleware/userAuth.js";
import UserModel from "../models/user.model.js";

const userRouter = Router();

userRouter.get("/me", userAuth, async (req: Request, res: Response) => {
  const authReq = req as any;
  const user = authReq.user;
  try {
    if (mongoose.connection.readyState >= 1 && user?.id) {
      const me = await UserModel.findById(user.id);
      if (me) {
        return res.status(200).json({ success: true, user: me });
      }
    }
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(200).json({ success: true, user });
  }
});

export default userRouter;
