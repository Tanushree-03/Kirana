import mongoose from "mongoose";

export async function GET() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: "kirana" });
    await mongoose.connection.db.command({ ping: 1 });

    return Response.json({ database: "connected" });
  } catch (error) {
    console.error("Database check failed:", error.message);
    return Response.json({ database: "unavailable" }, { status: 503 });
  }
}
