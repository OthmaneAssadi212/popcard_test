import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";

export const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(
      new AppError("Missing or invalid Bearer token", 401, "UNAUTHORIZED"),
    );
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return next(
      new AppError("Missing or invalid Bearer token", 401, "UNAUTHORIZED"),
    );
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next();
  } catch (error) {
    return next(new AppError("Invalid or expired token", 401, "UNAUTHORIZED"));
  }
};
