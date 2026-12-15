import mongoose from "mongoose";

export { mongoose };

// Connects this process to one database. Each service passes its own dbName
// (latch_identity, latch_authz, ...) so services never share a database even on one cluster.
export async function connectMongo(uri: string, dbName: string) {
    if (!uri.trim()) {
        throw new Error("Mongo URI is required");
    }
    // Already connected (e.g. several test files in one run): reuse the connection
    if (mongoose.connection.readyState === 1) {
        return;
    }
    try {
        await mongoose.connect(uri, { dbName });
        console.log(`Connected to MongoDB database "${dbName}"`);
    } catch (error) {
        throw new Error("Unable to connect to MongoDB", { cause: error });
    }
}

export async function disconnectMongo() {
    await mongoose.disconnect();
}

// Strict 24-hex check. mongoose.isValidObjectId also accepts any 12-character string,
// which would let ids like "aaaaaaaaaaaa" through to queries.
export function isValidObjectId(value: string): boolean {
    return /^[0-9a-f]{24}$/i.test(value);
}

export function currentDatabaseName(): string | undefined {
    return mongoose.connection.db?.databaseName;
}

// Test helper: refuse to touch anything that is not a *_test database, then empty
// the given models and make sure their indexes (unique, TTL) exist.
export async function resetTestDatabase(models: Array<mongoose.Model<any>>) {
    const dbName = currentDatabaseName();
    if (!dbName?.endsWith("_test")) {
        throw new Error(`Refusing to wipe database "${dbName}": tests only run against a *_test database`);
    }
    await Promise.all(models.map((m) => m.deleteMany({})));
    await Promise.all(models.map((m) => m.init()));
}
