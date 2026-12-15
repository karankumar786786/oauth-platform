import { connect } from "mongoose";
export * from "./models";

export async function connectDB(uri: string | undefined) {
  if (!uri || !uri?.trim()) {
    throw new Error("URI is required");
  }
  try {
    await connect(uri);
    console.log("Database is connected successfully");
  } catch (error) {
    throw new Error("Unable to connect with db", { cause: error });
  }
}
