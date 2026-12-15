import { connectMongo } from "@oauth/mongo";
import { config } from "./config";
import { app } from "./app";

;(async () => {
    try {
        await connectMongo(config.MONGO_URI, config.MONGO_DB);
        app.listen(config.PORT, () => {
            console.log(`authorization listening on port ${config.PORT} (identity at ${config.IDENTITY_URL})`);
        });
    } catch (error) {
        console.error("error in starting authorization service", error);
        process.exit(1);
    }
})();
