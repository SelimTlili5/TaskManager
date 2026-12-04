const express = require("express");
const router = express.Router();
const Task = require("../models/Task");

// Récupérer les tâches
router.get("/", async (req, res) => {
  const tasks = await Task.find();
  res.json(tasks);
});

// Ajouter une tâche
router.post("/", async (req, res) => {
  const task = await Task.create({
    title: req.body.title
  });
  res.status(201).json(task);
});

// Modifier une tâche
router.put("/:id", async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );
  res.json(task);
});

// Supprimer une tâche
router.delete("/:id", async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  res.json({ message: "Tâche supprimée" });
});

module.exports = router;