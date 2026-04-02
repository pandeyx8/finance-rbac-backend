import jwt from "jsonwebtoken"
import { User } from "../models/userModel.js"
import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js"


export const verifyJWT = asyncHandler(async (req, res, next) => {

  //extracting token
  const token = req.cookies.accessToken || req.header("Authorization")?.replace("Bearer ", "")

  if (!token) {
    throw new ApiError(401, "Unauthorized")
  }

  try {//verifying the token
    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)

    const user = await User.findById(decodedToken?._id).select("-password -refreshToken")

    if (!user) {
      throw new ApiError(401, "Unauthorized")
    }

    req.user = user

    next()

  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid access Token")
  }
})