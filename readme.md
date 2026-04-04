# Finance Data Processing and Access Control Backend

## Project Summary
This project implements a finance backend with role-based access control for three roles: Viewer, Analyst, and Admin.

Technology stack:
- Node.js
- Express
- MongoDB (Mongoose)
- JWT authentication

## Implementation Scope
The backend includes:
- User registration, login, logout, and profile/password updates.
- User role and status management (Admin only).
- Financial records create/read/update/delete with role restrictions.
- Dashboard summary and insights endpoints.
- Centralized error handling and request validation.

## Folder Structure
```
src/
  app.js
  index.js
  constant.js
  db/
    index.js
  controllers/
    userController.js
    financialRecordController.js
    dashboardController.js
  middleware/
    authMiddleware.js
    roleCheck.js
  models/
    userModel.js
    finRecordModel.js
  routes/
    userRoutes.js
    financialRecordRoute.js
    dashboardRoutes.js
  utils/
    apiError.js
    apiResponse.js
    asyncHandler.js
```

## Setup and Run
1. Install dependencies:
```bash
npm install
```
2. Create a `.env` file in the project root.
3. Run the server:
```bash
npm run dev
```

## Required Environment Variables
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017
ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d
CORS_ORIGIN=http://localhost:5173
```

## Authentication
After login, send the token in request headers:

`Authorization: Bearer <access_token>`

Token resolution order in middleware:
- Authorization header (preferred)
- accessToken cookie (fallback)

This prevents stale cookies from overriding an explicit Bearer token during API testing.

## Role Definitions
1. Viewer
- Can view own financial records (read-only).
- Can access basic dashboard summary.
- Cannot modify any data.
- Cannot access other users' data.
- Cannot manage users.

2. Analyst
- Can read own financial records.
- Can filter financial records.
- Can view dashboard summary and dashboard insights.
- Cannot create, update, or delete records.
- Cannot manage users.

3. Admin
- Full access to financial record CRUD.
- Can view records of any specific user.
- Can manage users (role and status).
- Can access dashboard summary and insights for all users.

## Role-to-Route Access Matrix

### Auth Routes (`/api/v1/auth`)
1. `POST /register` -> public
2. `POST /login` -> public
3. `POST /logout` -> authenticated user
4. `PATCH /password` -> authenticated user
5. `PATCH /account` -> authenticated user
6. `GET /` -> admin
7. `PATCH /:userId/role` -> admin
8. `PATCH /:userId/status` -> admin

### Financial Routes (`/api/v1/finance`)
1. `POST /create` -> admin
2. `GET /records` -> viewer, analyst, admin (own data for viewer and analyst)
3. `GET /record/:id` -> viewer, analyst, admin (own data for viewer and analyst)
4. `GET /records/user/:userId` -> admin
5. `PUT /update/:id` -> admin
6. `DELETE /delete/:id` -> admin

Query filters on `GET /records`:
- `type`
- `category`
- `startDate`
- `endDate`
- `sortBy`
- `sortOrder`

### Dashboard Routes (`/api/v1/dashboard`)
1. `GET /summary` -> viewer, analyst, admin
2. `GET /insights` -> analyst, admin

Optional dashboard query params:
- `startDate`
- `endDate`
- `trend=monthly|weekly`
- `userId` (admin usage)

Dashboard RBAC data scope:
- Viewer: own records only (summary)
- Analyst: own records only (summary + insights)
- Admin: all users by default, or one specific user with `userId`

Dashboard validation behavior:
- `startDate` and `endDate` must be valid dates.
- `trend` only accepts `monthly` or `weekly`.
- non-admin users get `403` if they pass `userId`.

## Data Model Summary

### User
- username (unique)
- fullname
- email (unique)
- password (hashed)
- role: viewer | analyst | admin
- status: active | inactive

### Financial Record
- amount
- type: income | expense
- category
- date
- note
- createdBy (user reference)

## Validation and Reliability
- Request validation uses express-validator.
- Invalid requests return structured API errors.
- Centralized error handling standardizes error responses.
- Model constraints enforce key data rules (enums, required fields, numeric checks).
- Verified manual RBAC testing through Postman.

## Response Format
Success and error responses follow a consistent format:
- success
- message
- data
- errors

## Assumptions and Tradeoffs
1. JWT is used as stateless authentication with bearer tokens.
2. Role checks are enforced at route level through middleware.
3. Ownership filtering for non-admin users is handled in controller logic.
4. Service logic is kept in controllers in this version for a faster internship submission.

## Data Access Rules
- Viewer and Analyst can only access their own financial records.
- Admin can access records of all users.
- Ownership is enforced using the `createdBy` field in financial records.

## Security Considerations
- Passwords are hashed using bcrypt before storage.
- JWT tokens are used for stateless authentication.
- Role-based middleware restricts unauthorized access.
- Inactive users are blocked from protected operations.
- Ownership checks prevent users from accessing other users' data.
