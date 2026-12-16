const mongoose = require('mongoose');

const exampleSchema = new mongoose.Schema({
    english: { type: String },
    falam: { type: String }
});

const definitionSchema = new mongoose.Schema({
    englishMeaning: { type: String },
    falamMeaning: { type: String, required: true },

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
            'pronoun',
            'article',
            'determiner',
            'abbreviation',
            'prefix',
            'suffix',
            'symbol',
            'phrase',
            'other'
        ]
    },

    phonetic: { type: String },

    examples: { type: [exampleSchema] },

    usage: { type: String }
});

const wordSchema = new mongoose.Schema({
    english: { type: String, required: true },
    falam: { type: String },
    phonetic: { type: String },
    category: { type: String },

    definition: { type: [definitionSchema] },

    variants: { type: [String] },
    relatedWords: { type: [String] },

    source: {
        file: { type: String },
        page: { type: Number },
        rawText: { type: String }
    }
}, {
    timestamps: true
});

const Word = mongoose.model('words', wordSchema);

module.exports = { Word };