const express = require("express");

const { createWord, getWords } = require("../controllers/wordController");

const router = express.Router();

router.get("/", getWords);

if (process.env.NODE_ENV !== "production" && !process.env.RENDER) {
  router.post("/", createWord);
}

module.exports = router;