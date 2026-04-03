import {
  createFinancialRecord, getFinancialRecords, getRecordById, getRecordsByUserId, updateRecord, deleteRecord
} from "../controllers/financialRecordController.js";
import { Router } from "express";
import { verifyJWT } from "../middleware/authMiddleware.js";
import { body } from "express-validator";
import { checkRole } from "../middleware/roleCheck.js";

const router = Router();

//create financial record route
router.post(
  "/create",
  verifyJWT,
  checkRole("admin"),
  [
    body("amount").isNumeric().withMessage("Amount must be a number"),
    body("type").isIn(["income", "expense"]).withMessage("Type must be either 'income' or 'expense'"),
    body("date").isISO8601().toDate().withMessage("Date must be a valid date"),
    body("category").trim().notEmpty().withMessage("Category is required"),
    body("createdBy").optional().isMongoId().withMessage("createdBy must be a valid user id")
  ],
  createFinancialRecord
);

router.get("/records", verifyJWT, checkRole("viewer", "analyst", "admin"), getFinancialRecords);
router.get("/records/user/:userId", verifyJWT, checkRole("admin"), getRecordsByUserId);
router.get("/record/:id", verifyJWT, checkRole("viewer", "analyst", "admin"), getRecordById);
router.put("/update/:id", verifyJWT, checkRole("admin"), updateRecord);
router.delete("/delete/:id", verifyJWT, checkRole("admin"), deleteRecord);

export default router;