const mongoose = require('mongoose');

const definitionSchema = new mongoose.Schema({
    englishMeaning: { type: String, required: true },
    falamMeaning: { type: String, required: true },
    englishExample: { type: String },
    falamExample: { type: String }
});

const wordSchema = new mongoose.Schema({
    english: { type: String, required: true },
    falam: { type: String, required: true },
    phonetic: { type: String },
    partOfSpeech: {
        type: String,
        enum: [
            'noun',
            'verb',
            'adjective',
            'adverb',
            'interjection',
            'conjunction',
            'preposition',
            'pronoun'
        ]
    },
    category: { type: String },
    definition: { type: [definitionSchema] }
});

const Word = mongoose.model('words', wordSchema);

module.exports = { Word };