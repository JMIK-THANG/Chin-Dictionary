const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config();

async function connectDB() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/dictionary");
    console.log("Connected to MongoDB");
  } catch (err) {
    console.error("Error connecting to MongoDB:", err);
  }
}

module.exports = { connectDB };
