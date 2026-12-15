import { connectMongo } from "@oauth/mongo";
import { config } from "./config";
import { app } from "./app";

;(async () => {
    try {
        await connectMongo(config.MONGO_URI, config.MONGO_DB);
        app.listen(config.PORT, () => {
            console.log(`identity listening on port ${config.PORT}`);
        });
    } catch (error) {
        console.error("error in starting identity service", error);
        process.exit(1);
    }
})();
