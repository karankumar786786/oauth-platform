import mongoose from "mongoose";
export * from "./models";

export async function connectDB(uri: string | undefined) {
  if (!uri || !uri?.trim()) {
    throw new Error("URI is required");
  }
  // Already connected (e.g. several test files in one run): reuse the connection
  if (mongoose.connection.readyState === 1) {
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log("Database is connected successfully");
  } catch (error) {
    throw new Error("Unable to connect with db", { cause: error });
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

// Name of the database the current connection points at (used by tests as a safety check)
export function currentDatabaseName(): string | undefined {
  return mongoose.connection.db?.databaseName;
}
