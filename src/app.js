import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
const app = express();


//basic configurations
app.use(express.json({limit : "16kb"}));
app.use(express.urlencoded({extended : true, limit : "16kb"}));
app.use(express.static("public"));
app.use(cookieParser());

//cors configurations

app.use(cors( {
  origin : process.env.CORS_ORIGIN ?.split(",") || "http://localhost:5173",
  credentials : true,
  methods : ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders : ["Authorization", "Content-Type"]
} ));


//importing routes
import userRouter from "./routes/userRoutes.js";
import financeRouter from "./routes/financialRecordRoute.js";
import dashboardRouter from "./routes/dashboardRoutes.js";

//using routes
app.use("/api/v1/auth", userRouter);
app.use("/api/v1/finance", financeRouter);
app.use("/api/v1/dashboard", dashboardRouter);

app.get("/api/v1", (req, res) => {
  res.status(200).json({
    success: true,
    message: "finance api v1 is running",
    data: {
      auth: "/api/v1/auth",
      finance: "/api/v1/finance",
      dashboard: "/api/v1/dashboard"
    }
  });
});

app.get("/", (req, res) => {
  res.send("welcome to finance management system API");
});

// centralized error handler
app.use((err, req, res, next) => {
  const statusCode = err?.statusCode || 500;

  return res.status(statusCode).json({
    success: false,
    message: err?.message || "Internal Server Error",
    errors: err?.errors || [],
    data: null,
  });
});


export {app}