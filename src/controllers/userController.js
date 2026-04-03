import { ApiError } from "../utils/apiError.js";
import { User } from "../models/userModel.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { validationResult } from "express-validator";

//register user
const registerUser = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg, errors.array());
  }

  const { username, fullname, email, password } = req.body;

  const normalizedFullname = fullname?.trim();
  const normalizedUsername = username?.trim()?.toLowerCase();
  const normalizedEmail = email?.trim()?.toLowerCase();

  if (
    [normalizedEmail, normalizedFullname, password, normalizedUsername].some((field) => !field)
  ) {
    throw new ApiError(400, "All fields are required");
  }

  const existedUser = await User.findOne({
    $or: [{ username: normalizedUsername }, { email: normalizedEmail }]
  });

  if (existedUser) {
    throw new ApiError(409, "User with this email or username already exists");
  }

  const createdUser = await User.create({
    username: normalizedUsername,
    fullname: normalizedFullname,
    email: normalizedEmail,
    password
  });

  const user = await User.findById(createdUser._id).select("-password");

  return res
    .status(201)
    .json(new ApiResponse(201, user, "User registered successfully"));
});

//login user
const loginUser = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  const normalizedUsername = username?.trim()?.toLowerCase();
  const normalizedEmail = email?.trim()?.toLowerCase();

  if ((!normalizedEmail && !normalizedUsername) || !password) {
    throw new ApiError(400, "Email or username and password are required");
  }

  const user = await User.findOne({
    $or: [{ username: normalizedUsername }, { email: normalizedEmail }]
  }).select("+password");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "User account is inactive");
  }

  const isPasswordCorrect = await user.isPasswordCorrect(password);

  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid credentials");
  }

  const accessToken = user.generateAccessToken();
  const loggedInUser = await User.findById(user._id).select("-password");

  return res
    .cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    })
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
          accessToken
        },
        "User logged in successfully"
      )
    );
});

//logout user
const logoutUser = asyncHandler(async (req, res) => {
  return res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  }).status(200).json(new ApiResponse(200, null, "User logged out successfully"));
});

//change password for logged in user
const changeCurrentPassword = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg, errors.array());
  }

  const { oldPassword, newPassword } = req.body;
  const user = await User.findById(req.user?._id).select("+password");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isPasswordValid = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordValid) {
    throw new ApiError(401, "Old password is incorrect");
  }

  user.password = newPassword;
  await user.save();

  return res.status(200).json(new ApiResponse(200, {}, "Password changed successfully"));

});

//update account details
const updateAccountDetails = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, errors.array()[0].msg, errors.array());
  }

  const { fullname, email } = req.body;
  const normalizedFullname = fullname?.trim();
  const normalizedEmail = email?.trim()?.toLowerCase();

  if (!normalizedFullname || !normalizedEmail) {
    throw new ApiError(400, "fullname and email are required");
  }

  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        fullname: normalizedFullname,
        email: normalizedEmail
      }
    },
    { new: true }
  ).select("-password");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res.status(200).json(new ApiResponse(200, user, "Account details updated successfully"));
});


//for admin only to fetch all users
const getallUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-password");

  return res.status(200).json(new ApiResponse(200, users, "Users retrieved successfully"));
});

//for admin only to update user role
const updateUserRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;
  const allowedRoles = ["viewer", "admin", "analyst"];

  if(req.user.role !== "admin"){
    throw new ApiError(403, "Only admins can update user roles");
  }

  if (!allowedRoles.includes(role)) {
    throw new ApiError(400, "Invalid role provided");
  }

  const updateUser = await User.findByIdAndUpdate(
    userId,
    { role },
    { new: true}
  ).select("-password");

  if(!updateUser){
    throw new ApiError(404, "User not found");
  }

  return res.status(200).json(new ApiResponse(200, updateUser, "User role updated successfully"));
});

//for admin only to update user status
const updateUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { status } = req.body;
  const allowedStatus = ["active", "inactive"];
  
  if(req.user.role !== "admin"){
    throw new ApiError(403, "Only admins can update user status");
  }

  if(!allowedStatus.includes(status)){
    throw new ApiError(400, "Invalid status provided");
  }

  const updateUser = await User.findByIdAndUpdate(
    userId,
    { status },
    { new: true }
  ).select("-password");

  if(!updateUser){
    throw new ApiError(404, "User not found");
  }

  return res.status(200).json(new ApiResponse(200, updateUser, "User status updated successfully"));
});



export { registerUser, loginUser, logoutUser, getallUsers, updateUserRole, updateUserStatus, changeCurrentPassword, updateAccountDetails };