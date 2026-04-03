import mongoose from "mongoose";
import FinancialRecord from "../models/finRecordModel.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

const getDashboardSummary = asyncHandler(async (req, res) => {
	const { startDate, endDate, trend = "monthly", userId } = req.query;

	const match = {};

	if (startDate || endDate) {
		match.date = {};
		if (startDate) match.date.$gte = new Date(startDate);
		if (endDate) match.date.$lte = new Date(endDate);
	}

	// Admin can inspect any user via query userId, others only their own data
	if (req.user.role === "admin") {
		if (userId) {
			if (!mongoose.Types.ObjectId.isValid(userId)) {
				throw new ApiError(400, "Invalid user id for dashboard filter");
			}
			match.createdBy = new mongoose.Types.ObjectId(userId);
		}
	} else {
		match.createdBy = new mongoose.Types.ObjectId(req.user._id);
	}

	const totals = await FinancialRecord.aggregate([
		{ $match: match },
		{
			$group: {
				_id: "$type",
				total: { $sum: "$amount" }
			}
		}
	]);

	const totalIncome = totals.find((t) => t._id === "income")?.total || 0;
	const totalExpense = totals.find((t) => t._id === "expense")?.total || 0;

	const categoryBreakdown = await FinancialRecord.aggregate([
		{ $match: match },
		{
			$group: {
				_id: "$category",
				total: { $sum: "$amount" }
			}
		},
		{ $sort: { total: -1 } }
	]);

	const recentActivity = await FinancialRecord.find(match)
		.sort({ date: -1 })
		.limit(10)
		.select("amount type category date note createdBy");

	const trendFormat = trend === "weekly" ? "%Y-%U" : "%Y-%m";

	const trendData = await FinancialRecord.aggregate([
		{ $match: match },
		{
			$group: {
				_id: {
					period: { $dateToString: { format: trendFormat, date: "$date" } },
					type: "$type"
				},
				total: { $sum: "$amount" }
			}
		},
		{ $sort: { "_id.period": 1 } }
	]);

	return res.status(200).json(
		new ApiResponse(
			200,
			{
				totals: {
					income: totalIncome,
					expense: totalExpense,
					netBalance: totalIncome - totalExpense
				},
				categoryBreakdown,
				recentActivity,
				trend,
				trendData
			},
			"Dashboard summary fetched successfully"
		)
	);
});

export { getDashboardSummary };
