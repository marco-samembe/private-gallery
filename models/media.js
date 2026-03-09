const mongoose = require("mongoose");

const MediaSchema = new mongoose.Schema({
  url: { type: String, required: true },
  name: { type: String, required: true },
  type: { type: String, required: true },
  user: { type: String, required: true }
});

module.exports = mongoose.model("Media", MediaSchema);