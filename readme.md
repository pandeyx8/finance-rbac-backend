# Finance Data Processing and Access Control Backend

## Project Summary
this project implements a finance backend with role-based access control for three roles: viewer, analyst, and admin.

technology stack:
- node.js
- express
- mongodb (mongoose)
- jwt authentication

## Implementation Scope
the backend includes:
- user registration, login, logout, and profile/password updates
- user role and status management (admin only)
- financial records create/read/update/delete with role restrictions
- dashboard summary and insights endpoints
- centralized error handling and request validation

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
    financialRecordRoutes.js
    dashboardRoutes.js
  utils/
    apiError.js
    apiResponse.js
    asyncHandler.js
```

## Setup and Run
1. install dependencies:
```bash
npm install
```
2. create a `.env` file in project root.
3. run the server:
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
after login, send token in request headers:

`Authorization: Bearer <access_token>`

## Role Definitions
1. viewer
- can view own financial records (read-only)
- can access basic dashboard summary
- cannot modify any data
- cannot access other users' data
- cannot manage users

2. analyst
- can read their own financial records
- can filter financial records
- can view dashboard summary and dashboard insights
- cannot create, update, or delete records
- cannot manage users

3. admin
- full access to financial record crud
- can view records of any specific user
- can manage users (role and status)
- can access dashboard summary and insights for all users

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
- request validation uses express-validator
- invalid requests return structured api errors
- centralized error handler standardizes error responses
- model constraints enforce key data rules (enums, required fields, numeric checks)

## Response Format
success and error responses follow a consistent format:
- success
- message
- data
- errors

## Assumptions and Tradeoffs
1. jwt is used as stateless auth with bearer tokens.
2. role checks are enforced at route level via middleware.
3. ownership filtering for non-admin users is handled in controller logic.
4. service layer is not separated into dedicated files in this version; logic is organized in controllers for a faster internship submission.

## Data Access Rules
- viewer and analyst can only access their own financial records.
- admin can access records of all users.
- ownership is enforced using the `createdBy` field in financial records.

## Security Considerations
- passwords are hashed using bcrypt before storage.
- jwt tokens are used for stateless authentication.
- role-based middleware restricts unauthorized access.
- inactive users are blocked from protected operations.
- ownership checks prevent users from accessing other users' data.
