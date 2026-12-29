"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const mongodb_1 = require("mongodb");
const app = (0, express_1.default)();
const port = Number(process.env.PORT || 5000);
const mongoUri = process.env.MONGODB_URI;
app.use((0, cors_1.default)({ origin: process.env.CLIENT_ORIGIN ?? "https://ajeer.qiwa.online" }));
app.use(express_1.default.json());
app.get("/api/health", (_req, res) => {
    res.json({ ok: true, message: "API is running" });
});
async function startServer() {
    if (!mongoUri)
        throw new Error("Set MONGODB_URI in your .env file.");
    app.get("/", (_req, res) => {
        res.send("Admin Panel API is running");
    });
    const client = new mongodb_1.MongoClient(mongoUri);
    await client.connect();
    const db = client.db(process.env.MONGODB_DB ?? "adminPanel");
    app.locals.db = db;
    // db collections
    const permitCollection = db.collection("AddPermit");
    // permits
    app.post("/api/permits", async (req, res) => {
        try {
            const result = await permitCollection.insertOne(req.body);
            res
                .status(201)
                .json({ message: "Permit added", permitId: result.insertedId });
        }
        catch (error) {
            console.error("Failed to add permit:", error);
            res.status(500).json({ message: "Failed to add permit" });
        }
    });
    app.get("/api/permits/:permitID", async (req, res) => {
        try {
            const permit = await permitCollection.findOne({
                permitID: req.params.permitID,
            });
            if (!permit) {
                return res.status(404).json({ message: "Permit not found" });
            }
            return res.json(permit);
        }
        catch (error) {
            console.error("Failed to fetch permit:", error);
            return res.status(500).json({ message: "Failed to fetch permit" });
        }
    });
    app.listen(port, () => {
        console.log(`Server listening at http://localhost:${port}`);
    });
}
startServer().catch((error) => {
    console.error("Server failed to start:", error);
});
