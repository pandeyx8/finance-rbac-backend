import { Router } from "express";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { checkRole } from "../middleware/roleCheck.js";
import { getDashboardSummary, getDashboardInsights } from "../controllers/dashboardController.js";

const router = Router();

router.get("/summary", verifyJWT, checkRole("viewer", "analyst", "admin"), getDashboardSummary);
router.get("/insights", verifyJWT, checkRole("analyst", "admin"), getDashboardInsights);

export default router;
