const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

//app.use("/api/tasks", require("./routes/taskRoutes"));

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB connecté !");

    app.listen(process.env.PORT, () => {
      console.log(`Serveur lancé sur le port ${process.env.PORT}`);
    });
  })
  .catch(err => console.error(err));