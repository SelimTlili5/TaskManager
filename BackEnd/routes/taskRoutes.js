const express = require("express");
const router = express.Router();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const Task = require("../models/Task");
const upload = require("../middleware/uploads");
const authMiddleware = require("../middleware/authMiddleware");

const uploadDir = path.join(__dirname, "../uploads");

// Vérifier que la tâche appartient à l'utilisateur connecté
async function getUserTask(taskId, userId) {
  if (!mongoose.Types.ObjectId.isValid(taskId)) {
    return null;
  }

  return Task.findOne({
    _id: taskId,
    user: userId
  });
}

// Vérifier la signature réelle du fichier
function isValidFile(filePath, mimeType) {
  const buffer = Buffer.alloc(12);

  const fd = fs.openSync(filePath, "r");

  try {
    fs.readSync(fd, buffer, 0, 12, 0);
  } finally {
    fs.closeSync(fd);
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
  }

  if (mimeType === "image/gif") {
    return buffer.toString("ascii", 0, 3) === "GIF";
  }

  if (mimeType === "image/webp") {
    return buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";
  }

  if (mimeType === "application/pdf") {
    return buffer.toString("ascii", 0, 5) === "%PDF-";
  }

  return false;
}

// Supprimer un fichier du disque
function deleteLocalFile(filename) {
  const safeName = path.basename(filename);
  const filePath = path.join(uploadDir, safeName);

  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

// CREATE TASK
router.post(
  "/",
  authMiddleware,
  upload.array("attachments", 5),
  async (req, res) => {
    try {
      const files = req.files || [];

      for (const file of files) {
        if (!isValidFile(file.path, file.mimetype)) {
          files.forEach(f => deleteLocalFile(f.filename));

          return res.status(400).json({
            message: "Fichier invalide"
          });
        }
      }

      const attachments = files.map(file => ({
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        mimeType: file.mimetype,
        size: file.size
      }));

      const task = await Task.create({
        title: req.body.title,
        description: req.body.description,
        completed: req.body.completed === "true",
        user: req.user.id,
        attachments
      });

      res.status(201).json(task);

    } catch (error) {
      (req.files || []).forEach(file => {
        deleteLocalFile(file.filename);
      });

      res.status(500).json({
        message: error.message
      });
    }
  }
);

// GET ALL TASKS
router.get("/", authMiddleware, async (req, res) => {
  try {
    const tasks = await Task.find({
      user: req.user.id
    }).sort({ createdAt: -1 });

    res.json(tasks);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// GET ONE TASK
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const task = await getUserTask(
      req.params.id,
      req.user.id
    );

    if (!task) {
      return res.status(404).json({
        message: "Tâche introuvable"
      });
    }

    res.json(task);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// UPDATE TASK
router.put(
  "/:id",
  authMiddleware,
  upload.array("attachments", 5),
  async (req, res) => {
    try {
      const task = await getUserTask(
        req.params.id,
        req.user.id
      );

      if (!task) {
        (req.files || []).forEach(f => deleteLocalFile(f.filename));

        return res.status(404).json({
          message: "Tâche introuvable"
        });
      }

      const files = req.files || [];

      for (const file of files) {
        if (!isValidFile(file.path, file.mimetype)) {
          files.forEach(f => deleteLocalFile(f.filename));

          return res.status(400).json({
            message: "Fichier invalide"
          });
        }
      }

      if (req.body.title !== undefined) {
        task.title = req.body.title;
      }

      if (req.body.description !== undefined) {
        task.description = req.body.description;
      }

      if (req.body.completed !== undefined) {
        task.completed = req.body.completed === "true";
      }

      const newAttachments = files.map(file => ({
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        mimeType: file.mimetype,
        size: file.size
      }));

      task.attachments.push(...newAttachments);

      await task.save();

      res.json(task);

    } catch (error) {
      (req.files || []).forEach(f => deleteLocalFile(f.filename));

      res.status(500).json({
        message: error.message
      });
    }
  }
);

// UPLOAD ATTACHMENTS
router.post(
  "/:id/attachments",
  authMiddleware,
  upload.array("attachments", 5),
  async (req, res) => {
    try {
      const task = await getUserTask(
        req.params.id,
        req.user.id
      );

      if (!task) {
        (req.files || []).forEach(f => deleteLocalFile(f.filename));

        return res.status(404).json({
          message: "Tâche introuvable"
        });
      }

      const files = req.files || [];

      for (const file of files) {
        if (!isValidFile(file.path, file.mimetype)) {
          files.forEach(f => deleteLocalFile(f.filename));

          return res.status(400).json({
            message: "Format de fichier invalide"
          });
        }
      }

      const attachments = files.map(file => ({
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        mimeType: file.mimetype,
        size: file.size
      }));

      task.attachments.push(...attachments);

      await task.save();

      res.status(201).json(task);

    } catch (error) {
      (req.files || []).forEach(f => deleteLocalFile(f.filename));

      res.status(500).json({
        message: error.message
      });
    }
  }
);

// DOWNLOAD ATTACHMENT
router.get(
  "/:id/attachments/:attachmentId/download",
  authMiddleware,
  async (req, res) => {
    try {
      const task = await getUserTask(
        req.params.id,
        req.user.id
      );

      if (!task) {
        return res.status(404).json({
          message: "Tâche introuvable"
        });
      }

      const attachment = task.attachments.id(
        req.params.attachmentId
      );

      if (!attachment) {
        return res.status(404).json({
          message: "Fichier introuvable"
        });
      }

      const filePath = path.join(
        uploadDir,
        path.basename(attachment.filename)
      );

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: "Fichier absent du serveur"
        });
      }

      res.download(
        filePath,
        attachment.originalName
      );

    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// DELETE ATTACHMENT
router.delete(
  "/:id/attachments/:attachmentId",
  authMiddleware,
  async (req, res) => {
    try {
      const task = await getUserTask(
        req.params.id,
        req.user.id
      );

      if (!task) {
        return res.status(404).json({
          message: "Tâche introuvable"
        });
      }

      const attachment = task.attachments.id(
        req.params.attachmentId
      );

      if (!attachment) {
        return res.status(404).json({
          message: "Fichier introuvable"
        });
      }

      deleteLocalFile(attachment.filename);

      attachment.deleteOne();

      await task.save();

      res.json({
        message: "Pièce jointe supprimée",
        task
      });

    } catch (error) {
      res.status(500).json({
        message: error.message
      });
    }
  }
);

// DELETE TASK
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const task = await getUserTask(
      req.params.id,
      req.user.id
    );

    if (!task) {
      return res.status(404).json({
        message: "Tâche introuvable"
      });
    }

    task.attachments.forEach(attachment => {
      deleteLocalFile(attachment.filename);
    });

    await task.deleteOne();

    res.json({
      message: "Tâche supprimée"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

module.exports = router;