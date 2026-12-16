PHONETIC_MAP = str.maketrans({
    "E": "ə",
    "F": "æ",
    "I": "ɪ",
    "U": "ʊ",
    "V": "ʌ",
    "W": "ð",
    "S": "ʃ",
    "B": "ɒ",
    "T": "θ",
    "Z": "ʒ",
    "R": "(r)",
    "C": "ɔ",
    "N": "ŋ",
    "3": "ɜ",
    "A": "ɑ",
    "7": "US",
    "G": "g",
    "{": "ˈ",
    "}": "ˌ",
})

TEXT_MAP = str.maketrans({
    "q": "ṭ",
    "ç": "q",
})

SYMBOL_MAP = str.maketrans({
    "\uf0a1": "○",
    "\uf06f": "□",
    "\uf077": "▷",
    "\uf05f": "→",
    "\uf0f0": "⇒",
    "\uf08e": "⇨",
})


def normalize_text(text, font):
    if font == "DictionaryPhoeneticBT":
        return text.translate(PHONETIC_MAP)

    if font.startswith("Wingdings"):
        return text.translate(SYMBOL_MAP)

    if font in [
        "DictionaryBT",
        "DictionaryBTItalic",
        "DictionaryRoot",
        "DictionaryBTBold",
        "DictionaryBT-SC700",
    ]:
        return text.translate(TEXT_MAP)

    return text
