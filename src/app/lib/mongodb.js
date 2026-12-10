import "server-only";
import mongoose from "mongoose";

export async function getDatabase() {
  globalThis.kiranaMongoConnection ??= mongoose
    .connect(process.env.MONGODB_URI, { dbName: "kirana" })
    .catch((error) => {
      globalThis.kiranaMongoConnection = undefined;
      throw error;
    });

  const mongooseInstance = await globalThis.kiranaMongoConnection;
  return mongooseInstance.connection.db;
}
