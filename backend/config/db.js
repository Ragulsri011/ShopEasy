const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes("<db-user>") || uri.includes("<cluster-host>")) {
    throw new Error("MONGO_URI is missing. Add your MongoDB Atlas connection string to backend/.env.");
  }

  mongoose.connection.on("connected", () => console.log("MongoDB connected."));
  mongoose.connection.on("error", (error) => console.error("MongoDB connection error:", error.message));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  return mongoose.connection;
}

module.exports = connectDB;
