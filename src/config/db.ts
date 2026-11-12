import mongoose from "mongoose";

// Never buffer commands indefinitely if MongoDB is offline or in standby mode
mongoose.set("bufferCommands", false);

let isConnecting = false;

function formatMongoUri(uri: string): string {
  try {
    const parsed = new URL(uri);
    if (!parsed.pathname || parsed.pathname === "/" || parsed.pathname === "") {
      parsed.pathname = "/ricoz";
      return parsed.toString();
    }
    return uri;
  } catch {
    if (!uri.includes("/ricoz")) {
      const questionIdx = uri.indexOf("?");
      if (questionIdx !== -1) {
        return `${uri.substring(0, questionIdx)}/ricoz${uri.substring(questionIdx)}`;
      }
      return `${uri.replace(/\/+$/, "")}/ricoz`;
    }
    return uri;
  }
}

export default async function connectDB() {
  try {
    if (mongoose.connection.readyState >= 1) {
      return;
    }
    if (isConnecting) {
      return;
    }

    const uri = process.env.MONGODB_URI;
    if (!uri) {
      return;
    }

    isConnecting = true;
    const dbUri = formatMongoUri(uri);
    await mongoose.connect(dbUri, { serverSelectionTimeoutMS: 5000 });
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.warn("MongoDB connection warning:", (error as Error).message);
  } finally {
    isConnecting = false;
  }
}
