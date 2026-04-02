import { Router } from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getallUsers,
  updateUserRole,
  updateUserStatus,
  changeCurrentPassword,
  getCurrentUser,
  updateAccountDetails
} from "../controllers/userController.js";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { checkRole } from "../middleware/roleCheck.js";
import { body } from "express-validator";

const router = Router();

// public routes
router.post(
  "/register",
  [
    body("username").trim().notEmpty().withMessage("Username is required"),
    body("fullname").trim().notEmpty().withMessage("Fullname is required"),
    body("email").trim().isEmail().withMessage("Invalid email format"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  registerUser
);
router.post("/login", loginUser);

//protected routes
router.post("/logout", verifyJWT, logoutUser);
router.get("/", verifyJWT, checkRole("admin"), getallUsers);
router.patch("/:userId/role", verifyJWT, checkRole("admin"), updateUserRole);
router.patch("/:userId/status", verifyJWT, checkRole("admin"), updateUserStatus);
router.patch(
  "/password",
  verifyJWT,
  [
    body("oldPassword").notEmpty().withMessage("Old password is required"),
    body("newPassword").notEmpty().withMessage("New password is required"),
  ],
  changeCurrentPassword
);
router.get("/me", verifyJWT, getCurrentUser);
router.patch(
  "/account",
  verifyJWT,
  [
    body("fullname").notEmpty().withMessage("Fullname is required"),
    body("email").isEmail().withMessage("Invalid email format"),
  ],
  updateAccountDetails
);


export default router;
