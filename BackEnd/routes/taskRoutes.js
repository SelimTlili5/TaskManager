
const express = require("express");
const router = express.Router();

const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

// Normaliser les tags et supprimer les doublons
function normalizeTags(tags) {
  if (tags === undefined) return undefined;

  const values = Array.isArray(tags)
    ? tags
    : String(tags).split(",");

  return [...new Set(
    values.map(tag => String(tag).trim()).filter(Boolean)
  )];
}

// CREATE : ajouter une tâche
router.post("/", async (req, res) => {
  try {
    const { title } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        message: "Le titre est obligatoire."
      });
    }

    const task = await Task.create({
      title: title.trim(),
      tags: normalizeTags(req.body.tags) || [],
      user: req.user.id
    });

    res.status(201).json(task);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// READ : afficher, rechercher et filtrer
router.get("/", async (req, res) => {
  try {
    const query = { user: req.user.id };

    const search = String(
      req.query.search || req.query.title || ""
    ).trim();

    const tag = String(req.query.tag || "").trim();

    // Recherche par titre
    if (search) {
      query.title = {
        $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        $options: "i"
      };
    }

    // Filtrage par tag
    if (tag) {
      query.tags = { $in: [tag] };
    }

    const tasks = await Task.find(query)
      .sort({ createdAt: -1 });

    res.json(tasks);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE : modifier une tâche
router.put("/:id", async (req, res) => {
  try {
    const updates = {};

    if (req.body.title !== undefined) {
      if (!String(req.body.title).trim()) {
        return res.status(400).json({
          message: "Le titre est obligatoire."
        });
      }

      updates.title = String(req.body.title).trim();
    }

    if (req.body.completed !== undefined) {
      updates.completed = req.body.completed;
    }

    if (req.body.tags !== undefined) {
      updates.tags = normalizeTags(req.body.tags);
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        message: "Tâche introuvable"
      });
    }

    res.json(task);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE : supprimer une tâche
router.delete("/:id", async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!task) {
      return res.status(404).json({
        message: "Tâche introuvable"
      });
    }

    res.json({
      message: "Tâche supprimée avec succès"
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
