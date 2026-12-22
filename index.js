require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/dbConfig");
const formRoutes = require("./routes/formRoutes");

const app = express();

// One hosting proxy (Render) sits in front, so the client IP is the last X-Forwarded-For hop.
app.set("trust proxy", 1);

// Middleware for CORS
const allowedOrigins = [
  "http://localhost:3000", // Local development frontend
  "http://localhost:5001", // Local development backend
  "https://www.thepathwise.org", // Deployed frontend
  "https://pathwise-website-c55a.vercel.app", // Deployed frontend (Vercel link)
  "https://pathwise-website-server.onrender.com", // Deployed backend
];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (e.g., mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true, // Allow cookies and other credentials
};

app.use(cors(corsOptions));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database connection
connectDB();

// For uptime checks: 503 while applications could not be saved.
app.get("/healthz", (req, res) => {
  const ok = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  res.status(ok ? 200 : 503).json({ ok });
});

// Routes
app.use("/api/forms", formRoutes);

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
