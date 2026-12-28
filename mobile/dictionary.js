import * as SQLite from 'expo-sqlite';
import { search } from './offlineSearch';
import { months, occasions } from './wordOfTheDay';

export function dailyWord(date) {
  const day = date.getDate();
  const month = date.getMonth();
  const key = [month + 1, day].map((number) => String(number).padStart(2, '0')).join('-');
  const words = months[month];
  return occasions[key] || words[(day - 1) % words.length];
}

let database;

async function openDictionary() {
  const name = 'dictionary-v6.db';
  await SQLite.importDatabaseFromAssetAsync(name, { assetId: require('./assets/dictionary.db') });
  return SQLite.openDatabaseAsync(name);
}

export async function lookup(word, options, signal) {
  if (!database) database = openDictionary().catch(error => {
    database = null;
    throw error;
  });
  const db = await database;
  if (!signal.aborted) return search(db, word, options);
}
