const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");
const { uploadForm } = require("../controllers/formController");

const router = express.Router();

// Resumes stay in memory: a temporary file can be left behind, or committed, by mistake.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 20, fieldSize: 20 * 1024 },
});

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many submissions. Please try again later." },
});

const REQUIRED_FIELDS = [
  "fullName",
  "email",
  "phone",
  "school",
  "currentYear",
  "industryPreference",
  "linkedin",
  "waitlistConsideration",
];

const badRequest = (res, message) => res.status(400).json({ success: false, message });

// Form submission with file upload
router.post("/submit", submitLimiter, upload.single("resume"), async (req, res, next) => {
  try {
    const formData = req.body || {};

    const missingFields = REQUIRED_FIELDS.filter((field) => !formData[field]);
    if (missingFields.length > 0) {
      return badRequest(res, `Missing required fields: ${missingFields.join(", ")}`);
    }

    if (!req.file) return badRequest(res, "Resume file is required.");

    // The declared type comes from the client, so check the file signature as well.
    const isPdf =
      req.file.mimetype === "application/pdf" &&
      req.file.buffer.subarray(0, 1024).includes("%PDF-");
    if (!isPdf) return badRequest(res, "Only PDF files are allowed.");

    const form = await uploadForm(formData, req.file.buffer);

    // Log the ID only: submissions hold names, contact details and resume links.
    console.log("Form saved:", form.id);
    return res.status(201).json({ success: true });
  } catch (error) {
    return next(error);
  }
});

// eslint-disable-next-line no-unused-vars -- Express needs four parameters to see an error handler
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE" ? "Resume must be 10 MB or smaller." : "Invalid form upload.";
    return badRequest(res, message);
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return badRequest(res, `Invalid fields: ${Object.keys(error.errors).join(", ")}`);
  }
  console.error("Form submission failed:", error.name, error.message);
  return res
    .status(500)
    .json({ success: false, message: "Could not submit the form. Please try again later." });
});

module.exports = router;
