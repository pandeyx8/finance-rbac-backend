import mongoose from "mongoose";
import { DB_NAME } from "../constant.js";
import dotenv from 'dotenv';

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if(!mongoUri) console.log("Mongo db uri is not set");
    
    await mongoose.connect(mongoUri, {
      dbName: DB_NAME
    })
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
}

export default connectDB;