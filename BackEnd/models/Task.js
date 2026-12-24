const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema({
  originalName: {
    type: String,
    required: true
  },

  filename: {
    type: String,
    required: true
  },

  path: {
    type: String,
    required: true
  },

  mimeType: {
    type: String,
    required: true
  },

  size: {
    type: Number,
    required: true
  },

  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },

  description: {
    type: String
  },

  completed: {
    type: Boolean,
    default: false
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  attachments: {
    type: [attachmentSchema],
    default: []
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Task", taskSchema);