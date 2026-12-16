const express = require("express");

const cors = require("cors");

const { connectDB } = require("./config/db");
const wordRoutes = require("./routes/wordRoutes");

const app = express();
app.use(cors())
app.use(express.json());

app.use("/api/words", wordRoutes);

const port = Number(process.env.PORT || 5000);
connectDB().then(() => {
  app.listen(port, () => console.log("Server listening on port", port));
}).catch(() => {
  console.error("MongoDB unavailable. Check MONGODB_URI and network access.");
  process.exitCode = 1;
});
