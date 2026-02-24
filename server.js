const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const bcrypt = require("bcryptjs");

const app = express();
app.use(cors());
app.use(express.json());

// ==================
// MongoDB Connection
// ==================
mongoose.connect("mongodb://127.0.0.1:27017/bookbridge")
.then(() => console.log("MongoDB connected"))
.catch(err => console.log(err));

// ==================
// Schemas
// ==================

// User Schema
const userSchema = new mongoose.Schema({
  username: String,
  email: { type: String, unique: true },
  password: String
});

const User = mongoose.model("User", userSchema);

// Upload Schema
const uploadSchema = new mongoose.Schema({
  email: String,
  phone: String,
  branch: String,
  sem: String,
  subject: String,
  type: String,
  author: String,
  frontFile: String,
  tocFile: String,
  createdAt: { type: Date, default: Date.now }
});

const Upload = mongoose.model("Upload", uploadSchema);

// ==================
// Multer Setup
// ==================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage });

// Create uploads folder automatically
const fs = require("fs");
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

// ==================
// AUTH ROUTES
// ==================

// 🔹 SIGNUP
app.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.json({ success: false, message: "User already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);

    await User.create({
      username,
      email,
      password: hashed
    });

    res.json({ success: true, message: "Signup successful" });
  } catch (err) {
    res.json({ success: false, message: "Signup failed" });
  }
});

// 🔹 LOGIN
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.json({ success: false, message: "Invalid password" });
    }

    res.json({ success: true, message: "Login successful" });
  } catch (err) {
    res.json({ success: false, message: "Login failed" });
  }
});

// ==================
// FILE UPLOAD
// ==================
app.post(
  "/api/upload",
  upload.fields([
    { name: "frontFile", maxCount: 1 },
    { name: "tocFile", maxCount: 1 }
  ]),
  async (req, res) => {
    try {
      const {
        email,
        phone,
        branch,
        sem,
        subject,
        type,
        author
      } = req.body;

      const frontFile = req.files.frontFile?.[0]?.filename || "";
      const tocFile = req.files.tocFile?.[0]?.filename || "";

      await Upload.create({
        email,
        phone,
        branch,
        sem,
        subject,
        type,
        author,
        frontFile,
        tocFile
      });

      res.json({ success: true, message: "Upload saved successfully" });
    } catch (err) {
      console.error(err);
      res.json({ success: false, message: "Upload failed" });
    }
  }
);

// ==================
// GET ALL UPLOADS
// ==================
app.get("/uploads", async (req, res) => {
  try {
    const data = await Upload.find().sort({ createdAt: -1 });
    res.json(data);
  } catch (err) {
    res.json([]);
  }
});

// ==================
app.listen(5000, () => {
  console.log("Server running on port 5000");
});