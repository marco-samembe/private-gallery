require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");

const User = require("./models/User");
const Media = require("./models/Media");

const app = express();
app.use(express.json());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ message: "No token provided" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(403).json({ message: "Invalid token" });
  }
}

// Register
app.post("/register", async (req, res) => {
  const { email, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return res.status(400).json({ message: "User exists" });
  const hash = await bcrypt.hash(password, 10);
  const user = new User({ email, password: hash });
  await user.save();
  res.json({ message: "Registered" });
});

// Login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "User not found" });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Wrong password" });
  const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ token });
});

// File type detection
const typeMap = {
  image: ["image/png","image/jpg","image/jpeg","image/gif","image/webp"],
  video: ["video/mp4","video/webm","video/ogg"],
  audio: ["audio/mpeg","audio/wav","audio/ogg"],
  document: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain"
  ]
};
function detectType(mimetype) {
  for (let key in typeMap) if (typeMap[key].includes(mimetype)) return key;
  return "other";
}

// Upload
app.post("/upload", auth, upload.single("file"), async (req, res) => {
  try {
    const type = detectType(req.file.mimetype);
    const media = new Media({
      url: "/uploads/" + req.file.filename,
      name: req.file.originalname,
      type,
      user: req.user.id
    });
    await media.save();
    res.json({ message: "Uploaded" });
  } catch (err) {
    console.log(err);
    res.json({ message: "Upload error" });
  }
});

// Get media (sync with uploads folder)
app.get("/media", auth, async (req, res) => {
  try {
    const media = await Media.find({ user: req.user.id });
    const existing = media.filter(item => fs.existsSync(path.join(__dirname, item.url)));
    res.json(existing);
  } catch (err) {
    console.log(err);
    res.json({ message: "Error loading media" });
  }
});

// Delete media with confirmation
app.delete("/media/:id", auth, async (req, res) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) return res.status(404).json({ message: "Not found" });
    if (media.user !== req.user.id) return res.status(403).json({ message: "Unauthorized" });

    // Delete file from uploads folder
    const filePath = path.join(__dirname, media.url);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await Media.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    console.log(err);
    res.json({ message: "Delete error" });
  }
});

app.listen(process.env.PORT, () => console.log("Server running on port " + process.env.PORT));