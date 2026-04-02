import { Router } from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getallUsers,
  updateUserRole,
  updateUserStatus
} from "../controllers/userController.js";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { checkRole } from "../middleware/roleCheck.js";

const router = Router();

// public routes
router.post("/register", registerUser);
router.post("/login", loginUser);

//admin only
router.post("/logout", verifyJWT, logoutUser);
router.get("/", verifyJWT, checkRole("admin"), getallUsers);
router.patch("/:userId/role", verifyJWT, checkRole("admin"), updateUserRole);
router.patch("/:userId/status", verifyJWT, checkRole("admin"), updateUserStatus);

export default router;
