import { NextFunction, Request, Response } from "express";

function requireRole(role: "user" | "admin" | "operator" | "supervisor") {
  return (req: Request, res: Response, next: NextFunction) => {
    const authReq = req as any;
    const authUser = authReq.user;

    if (!authUser) {
      return res.status(401).json({
        success: false,
        message: "You are not authenticated",
      });
    }

    if (authUser.role !== role && authUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: `Forbidden: role '${authUser.role}' lacks permission for '${role}'`,
      });
    }

    next();
  };
}

export default requireRole;
