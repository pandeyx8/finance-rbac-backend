import { ApiError } from "../utils/apiError.js";
import FinancialRecord from "../models/finRecordModel.js";
import { User } from "../models/userModel.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { validationResult } from "express-validator";
import mongoose from "mongoose";


//create financial record
const createFinancialRecord = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg, errors.array());
  }

  const { amount, type, note, date, category, createdBy } = req.body;

  if (!amount || !type || !date || !category) {
    throw new ApiError(400, "Amount, type, date and category are required");
  }

  let recordOwnerId = req.user._id;
  if (createdBy) {
    if (!mongoose.Types.ObjectId.isValid(createdBy)) {
      throw new ApiError(400, "Invalid createdBy user id");
    }

    const owner = await User.findById(createdBy).select("role status");
    if (!owner) {
      throw new ApiError(404, "Target user for record not found");
    }
    if (!["viewer", "analyst", "admin"].includes(owner.role)) {
      throw new ApiError(400, "Admin can only assign records to viewer, analyst, or admin users");
    }

    recordOwnerId = owner._id;
  }

  const financialRecord = await FinancialRecord.create({
    amount,
    type,
    note,
    date,
    category,
    createdBy: recordOwnerId
  });

  return res.status(201).json(new ApiResponse(201, financialRecord, "Financial record created successfully"))
})

//get all financial records with filter, and sorting
const getFinancialRecords = asyncHandler(async (req, res) => {
  const { type, category, startDate, endDate, sortBy, sortOrder } = req.query;

  const filter = req.user.role === "admin" ? {} : { createdBy: req.user._id };
  if (type) {
    filter.type = type;
  }

  if (category) {
    filter.category = category;
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      filter.date.$gte = new Date(startDate);
    }
    if (endDate) {
      filter.date.$lte = new Date(endDate);
    }
  }

  const sortOptions = {};

  if (sortBy) {
    const sortField = sortBy === "date" ? "date" : "amount";
    sortOptions[sortField] = sortOrder === "desc" ? -1 : 1;
  }

  const financialRecords = await FinancialRecord.find(filter).sort(sortOptions);

  return res.status(200).json(new ApiResponse(200, financialRecords, "Financial records retrieved successfully"))
})

//get single record by record id
const getRecordById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid record id");
  }

  const record = await FinancialRecord.findById(id);
  if (!record) {
    throw new ApiError(404, "Financial record not found");
  }

  if (req.user.role !== "admin" && String(record.createdBy) !== String(req.user._id)) {
    throw new ApiError(403, "You can only view your own records");
  }

  return res.status(200).json(new ApiResponse(200, record, "Financial record retrieved successfully"))
})

//admin, get all records for a specific user id
const getRecordsByUserId = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user id");
  }

  const user = await User.findById(userId).select("_id role");
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const records = await FinancialRecord.find({ createdBy: userId }).sort({ date: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, records, "User financial records retrieved successfully"));
})

//update record
const updateRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { amount, type, note, date, category } = req.body;

  const record = await FinancialRecord.findById(id);

  if (!record) {
    throw new ApiError(404, "Financial record not found");
  }

  Object.assign(record, { amount, type, note, date, category });
  await record.save();

  return res.status(200).json(new ApiResponse(200, record, "Financial record updated successfully"))
})

//delete record
const deleteRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const record = await FinancialRecord.findById(id);

  if (!record) {
    throw new ApiError(404, "Financial record not found");
  }

  await record.deleteOne();

  return res.status(200).json(new ApiResponse(200, null, "Financial record deleted successfully"))
})


export { createFinancialRecord, getFinancialRecords, getRecordById, getRecordsByUserId, updateRecord, deleteRecord }
