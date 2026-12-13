const { Word } = require("../models/wordModel");

const createWord = async (req, res) => {
    try {
        const payload = req.body;
        const newWord = await Word.create(payload);

        res.status(201).json(newWord);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

const getWords = async (req, res) => {
    try {
       const search = req.query.search || "";
  console.log(search);
const words = await Word.find({
    $or: [
        { english: { $regex: search, $options: "i" } },
        { falam: { $regex: search, $options: "i" } }
    ]
});

        res.status(200).json(words);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createWord, getWords };