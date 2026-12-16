const mongoose = require("mongoose");

async function searchDictionary(req, res) {
  try {
    const q = String(req.query.q || "").trim().slice(0, 150);
    const letter = String(req.query.letter || "").toUpperCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 12;

    const collection = mongoose.connection
      .useDb("dictionary")
      .collection("entries");

    const filter = {};

    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");

      filter.$or = [
        { english: regex },
        { "definition.falamMeaning": regex },
        { text: regex },
        { variants: regex }
      ];
    } else if (/^[A-Z]$/.test(letter)) {
      filter.letter = letter;
    }

    const total = await collection.countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / limit));
    const current = Math.min(page, pages);

    const items = await collection
      .find(filter)
      .sort({ letter: 1, _id: 1 })
      .skip((current - 1) * limit)
      .limit(limit)
      .toArray();

    res.json({
      total,
      page: current,
      pages,
      items
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Search unavailable" });
  }
}

module.exports = { searchDictionary };