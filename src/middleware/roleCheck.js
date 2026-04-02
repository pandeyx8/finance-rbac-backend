import { ApiError } from "../utils/apiError.js";

export const checkRole = (...allowedRoles) => {
  return (req, res, next) => {

    if (!req.user) {
      throw new ApiError(401, "Unauthorized");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ApiError(403, "you are not allowed to access this resource");
    }

    next();
  };
};