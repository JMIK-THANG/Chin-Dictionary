const express = require("express");
const cors = require("cors");

const { connectDB } = require("./config/db");
const wordRoutes = require("./routes/wordRoutes");
const { searchDictionary } = require("./search");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/words", wordRoutes);
app.get("/api/search", searchDictionary);

app.get("/", (req, res) => {
  res.send("Dictionary API is running");
});

const port = Number(process.env.PORT || 5000);

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log("Server listening on port", port);
    });
  })
  .catch(() => {
    console.error("MongoDB unavailable.");
    process.exitCode = 1;
  });