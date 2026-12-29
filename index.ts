import "dotenv/config";
import cors from "cors";
import express from "express";
import { MongoClient, ObjectId, type Document, type Filter } from "mongodb";
const app = express();
const port = Number(process.env.PORT || 5000);

const mongoUri = process.env.MONGODB_URI;

const allowedOrigins = new Set([
  "http://localhost:3000",
  "https://ajeer.qiwa.online",
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
  }),
);

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, message: "API is running" });
});

async function startServer() {
  if (!mongoUri) throw new Error("Set MONGODB_URI in your .env file.");

  app.get("/", (_req, res) => {
    res.send("Admin Panel API is running");
  });

  const client = new MongoClient(mongoUri);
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
    } catch (error) {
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
    } catch (error) {
      console.error("Failed to fetch permit:", error);
      return res.status(500).json({ message: "Failed to fetch permit" });
    }
  });

  const editableFields = [
    "permitNumber",
    "permitType",
    "status",
    "startDate",
    "endDate",
    "workerName",
    "iqamaNumber",
    "nationality",
    "profession",
    "gender",
    "birthDate",
    "companyNumber",
    "companyName",
  ] as const;

  app.patch("/api/permits/:permitID", async (req, res) => {
    try {
      const updates: Record<string, string> = {};

      for (const field of editableFields) {
        if (req.body[field] !== undefined) {
          if (typeof req.body[field] !== "string") {
            return res
              .status(400)
              .json({ message: `${field} must be a string` });
          }

          updates[field] = req.body[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "No fields to update" });
      }

      const result = await permitCollection.updateOne(
        { permitID: req.params.permitID },
        { $set: updates },
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({ message: "Permit not found" });
      }

      const updatedPermit = await permitCollection.findOne({
        permitID: req.params.permitID,
      });

      return res.json({
        message: "Permit updated",
        permit: updatedPermit,
      });
    } catch (error) {
      console.error("Failed to update permit:", error);
      return res.status(500).json({ message: "Failed to update permit" });
    }
  });

  app.get("/api/permits", async (req, res) => {
    try {
      const permits = await permitCollection.find({}).toArray();
      return res.json(permits);
    } catch (error) {
      console.error("Failed to fetch permits:", error);
      return res.status(500).json({ message: "Failed to fetch permits" });
    }
  });

  app.delete("/api/permits/:permitID", async (req, res) => {
    try {
      const result = await permitCollection.deleteOne({
        permitID: req.params.permitID,
      });

      if (result.deletedCount === 0) {
        return res.status(404).json({ message: "Permit not found" });
      }

      return res.json({ message: "Permit deleted" });
    } catch (error) {
      console.error("Failed to delete permit:", error);
      return res.status(500).json({ message: "Failed to delete permit" });
    }
  });

  app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error("Server failed to start:", error);
});
