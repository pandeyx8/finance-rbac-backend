import mongoose from "mongoose";
import FinancialRecord from "../models/finRecordModel.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

const getDateFilter = (startDate, endDate) => {
	const dateFilter = {};

	if (startDate) {
		const start = new Date(startDate);
		if (Number.isNaN(start.getTime())) {
			throw new ApiError(400, "invalid startDate");
		}
		dateFilter.$gte = start;
	}

	if (endDate) {
		const end = new Date(endDate);
		if (Number.isNaN(end.getTime())) {
			throw new ApiError(400, "invalid endDate");
		}
		dateFilter.$lte = end;
	}

	return Object.keys(dateFilter).length ? dateFilter : null;
};

const buildMatch = (req) => {
	const { startDate, endDate, userId } = req.query;
	const match = {};

	const dateFilter = getDateFilter(startDate, endDate);
	if (dateFilter) {
		match.date = dateFilter;
	}

	if (req.user.role === "admin") {
		if (userId) {
			if (!mongoose.Types.ObjectId.isValid(userId)) {
				throw new ApiError(400, "invalid user id for dashboard filter");
			}
			match.createdBy = new mongoose.Types.ObjectId(userId);
		}
	} else {
		if (userId) {
			throw new ApiError(403, "only admin can filter dashboard by userId");
		}
		match.createdBy = new mongoose.Types.ObjectId(req.user._id);
	}

	return match;
};

const getTotals = async (match) => {
	const totals = await FinancialRecord.aggregate([
		{ $match: match },
		{
			$group: {
				_id: "$type",
				total: { $sum: "$amount" }
			}
		}
	]);

	const income = totals.find((t) => t._id === "income")?.total || 0;
	const expense = totals.find((t) => t._id === "expense")?.total || 0;

	return {
		income,
		expense,
		netBalance: income - expense
	};
};

const getDashboardSummary = asyncHandler(async (req, res) => {
	const match = buildMatch(req);
	const totals = await getTotals(match);

	return res.status(200).json(
		new ApiResponse(
			200,
			{ totals },
			"dashboard summary fetched successfully"
		)
	);
});

const getDashboardInsights = asyncHandler(async (req, res) => {
	const { trend = "monthly" } = req.query;
	if (!["monthly", "weekly"].includes(trend)) {
		throw new ApiError(400, "trend must be either monthly or weekly");
	}

	const match = buildMatch(req);
	const totals = await getTotals(match);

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
				totals,
				categoryBreakdown,
				recentActivity,
				trend,
				trendData
			},
			"dashboard insights fetched successfully"
		)
	);
});

export { getDashboardSummary, getDashboardInsights };
