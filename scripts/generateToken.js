import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const token = jwt.sign(
  {
    id: "staff_123",
    role: "staff"
  },
  process.env.JWT_SECRET,
  { expiresIn: "1h" }
);

console.log("TOKEN:");
console.log(token);