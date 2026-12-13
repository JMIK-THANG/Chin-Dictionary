const express = require("express");

const cors = require("cors");

const { connectDB } = require("./config/db");
const wordRoutes = require("./routes/wordRoutes");

const app = express();
app.use(cors())
app.use(express.json());

app.use("/api/words", wordRoutes);

app.listen(5000, () => {
    console.log("Server is running on port 5000");
});

connectDB();
