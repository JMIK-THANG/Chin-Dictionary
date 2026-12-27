// Each month repeats its list in order, starting on day 1.
export const months = [
  ["hope","purpose","courage","ambition","resolution","future"], // January
  ["unity","love","friendship","harmony","heritage","respect"], // February
  ["growth","flower","seed","garden","blossom","plant"], // March
  ["faith","renewal","life","light","hope","belief"], // April
  ["family","mother","father","child","care","love"], // May
  ["education","wisdom","success","knowledge","skill","study"], // June
  ["freedom","independence","liberty","justice","community","peace"], // July
  ["strength","patience","effort","endurance","determination","courage"], // August
  ["study","school","lesson","book","curiosity","knowledge"], // September
  ["seed","fruit","garden","autumn","grain","rice"], // October
  ["gratitude","blessing","thank","gift","love","friendship"], // November
  ["joy","light","winter","peace","family","Christmas"], // December
]

// MM-DD overrides the monthly rotation.
export const occasions = {
  "01-01": "hope",
  "02-20": "unity",
  "12-25": "peace"
}
