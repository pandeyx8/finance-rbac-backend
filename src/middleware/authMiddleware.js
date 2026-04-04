import jwt from "jsonwebtoken"
import { User } from "../models/userModel.js"
import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/apiError.js"


export const verifyJWT = asyncHandler(async (req, res, next) => {

  //extracting token
  const headerToken = req.header("Authorization")?.replace("Bearer ", "")
  const cookieToken = req.cookies.accessToken
  const tokens = [headerToken, cookieToken].filter(Boolean)

  if (!tokens.length) {
    throw new ApiError(401, "Unauthorized")
  }

  let user = null

  try {//verifying the token
    for (const token of tokens) {
      try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
        user = await User.findById(decodedToken?._id).select("-password")

        if (user) {
          break
        }
      } catch (error) {
        continue
      }
    }

    if (!user) {
      throw new ApiError(401, "Unauthorized")
    }

    req.user = user

    next()

  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid access Token")
  }
})