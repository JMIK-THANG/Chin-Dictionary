# English ↔ Chin Dictionary

Search English or Falam. Tap the star to save a word and the title to return home.

## Local setup

Use Node 24. Run npm ci in mobile and in dictionary-backend.
From mobile, run node buildDictionary.cjs with the authorized A–Z source on your computer.
The generated assets/dictionary.db stays out of Git. Increase the database version in
dictionary.js after changing the data so existing installations import the new copy.
Run npm start and open the project in Expo Go on the same Wi-Fi.

App.js controls the screens. Results.js displays meanings and examples.
dictionary.js opens the local SQLite file. offlineSearch.js finds matches.
wordOfTheDay.js holds the daily word list.

## Before publishing

Run node checkOffline.cjs. Check the Expo build archive contains mobile/assets/dictionary.db
and excludes the original sources, credentials and other projects. Confirm the package ID
before registering it. Run preview builds on real phones. Turn off Wi-Fi and mobile data,
close the installed app and reopen it. Check suggestions, meanings, favorites and audio.
Expo Go still needs a connection to the development server.

## Store listing draft

English ↔ Chin Dictionary

Look up English words and Falam translations offline. Read examples, listen to English
pronunciation, save favorites and discover a word each day.

Before submitting, provide device screenshots, a support contact and a public privacy
policy. Review device storage of history, favorites and settings and how the phone handles
speech. Complete the store privacy forms and check attribution against the distribution license.
