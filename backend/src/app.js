import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";

import routes from "./routes/route.js";
import { errorHandler } from "./middleware/errorHandler.js";
import webhooks from "./webhooks/index.js";

dotenv.config();

const app = express();

const configuredOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",").map(origin => origin.trim()).filter(Boolean)
    : [];
const developmentOrigins = [
    "http://localhost:3000",
    "http://localhost:4173",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
];
const allowedOrigins = [
    ...new Set([
        ...configuredOrigins,
        ...(process.env.NODE_ENV === "production" ? [] : developmentOrigins),
    ]),
];

console.log("Allowed CORS Origins:", allowedOrigins);

app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        console.warn(`CORS blocked origin: ${origin}`);
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));


app.use(cookieParser());

// Routes
app.set('trust proxy', 1);


app.use("/api", routes);
app.use("/webhooks", webhooks);

app.get("/loaderio-587885a6e85e4b8508e549a3e1eda73a/", (req, res) => {
    res.send("loaderio-587885a6e85e4b8508e549a3e1eda73a");
});

app.get("/health-check", (_req, res) => {

    res.status(200).json({
        status: "✅ OK",
        message: "🚀 Nasa E-Commerse API is running!",
        timestamp: new Date().toISOString(),
        uptime: `${process.uptime().toFixed(2)} seconds`,
        environment: process.env.NODE_ENV || "development",
    });
});
app.get('/some-route', (req, res) => {
    // Get IP address from the request
    const ip = req.headers['x-forwarded-for'];
    console.log('Client IP:', ip);
    res.send(`Your IP is ${ip}`);
});

// Error handler middleware (must be after all routes)
app.use(errorHandler);

export { app };
