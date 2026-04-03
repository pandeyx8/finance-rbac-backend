import { Router } from "express";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { checkRole } from "../middleware/roleCheck.js";
import { getDashboardSummary } from "../controllers/dashboardController.js";

const router = Router();

// Viewer, analyst, and admin can access dashboard insights.
router.get("/summary", verifyJWT, checkRole("viewer", "analyst", "admin"), getDashboardSummary);

export default router;
