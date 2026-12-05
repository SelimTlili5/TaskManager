const express = require("express");
const router = express.Router();

const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");

// Toutes les routes suivantes sont protégées
router.use(authMiddleware);

// CREATE : ajouter une tâche
router.post("/", async (req, res) => {
  try {
    const task = await Task.create({
      title: req.body.title,
      user: req.user.id
    });

    res.status(201).json(task);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// READ : afficher les tâches de l'utilisateur connecté
router.get("/", async (req, res) => {
  try {
    const tasks = await Task.find({
      user: req.user.id
    });

    res.json(tasks);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE : modifier une tâche
router.put("/:id", async (req, res) => {
  try {
    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id
      },
      {
        title: req.body.title,
        completed: req.body.completed
      },
      {
        new: true,
        runValidators: true
      }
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