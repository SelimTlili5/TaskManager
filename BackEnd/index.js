const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true // Set to true if you are sending cookies/auth headers
}));
app.use(express.json());

// Route d'accueil
app.get("/", (req, res) => {
  res.send("Task Manager API is running!");
});

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/tasks", require("./routes/taskRoutes"));

// Connexion MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connecté !");

    app.listen(process.env.PORT || 3000, () => {
      console.log("Serveur démarré sur le port " + (process.env.PORT));
    });
  })
  .catch((error) => {
    console.log("Erreur MongoDB :", error.message);
  });