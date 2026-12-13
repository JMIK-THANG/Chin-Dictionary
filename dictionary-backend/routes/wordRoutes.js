const express = require("express");

const { createWord, getWords } = require("../controllers/wordController");

const router = express.Router();

router.post("/", createWord);
router.get("/", getWords);

module.exports = router;