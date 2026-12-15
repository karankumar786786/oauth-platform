import cookieParser from "cookie-parser";
import express from "express";
import {masterRouter} from "./routes";
import {connectDB} from "@oauth/db";
import { errorHandler, notFoundHandler } from "@oauth/shared";
import { loadSession } from "./middleware";


const app = express();


app.use(express.json());
app.use(cookieParser());
app.use(loadSession);

app.use("/",masterRouter);

// must stay last: unknown routes → 404, then every thrown error → one JSON format
app.use(notFoundHandler);
app.use(errorHandler);


;(async ()=>{
    if (!process.env.PORT) {
        console.log("PORT is required");
        process.exit(1);
    }
    try {
        await connectDB(process.env.MONGO_URI);
        app.listen(process.env.PORT,()=>{
            console.log("app started at port number",process.env.PORT);
        });
    } catch (error) {
        console.log("error in starting auth server",error);
        process.exit(1);
    }
})()