/*
  SQLite stores times in UTC (CURRENT_TIMESTAMP). Reports must use the shop's own clock (Europe/Skopje:
  UTC+1, UTC+2 in summer time, which runs from the last Sunday of March 01:00 UTC to the last Sunday of
  October 01:00 UTC). skopjeSql(column) returns an SQL expression giving that column in Skopje time, exact
  for every row, so dates, hours and weekdays can be grouped in SQL.
*/
function lastSundayUtc(year, monthIndex) {
  const d = new Date(Date.UTC(year, monthIndex + 1, 0, 1, 0, 0)); // last day of the month, 01:00 UTC
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 19).replace("T", " ");
}

const FIRST_YEAR = 2024;
const LAST_YEAR = new Date().getUTCFullYear() + 2;
const SUMMER = [];
for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) SUMMER.push([lastSundayUtc(y, 2), lastSundayUtc(y, 9)]);

export function skopjeSql(column) {
  const summer = SUMMER.map(([a, b]) => `(${column} >= '${a}' AND ${column} < '${b}')`).join(" OR ");
  return `datetime(${column}, CASE WHEN ${summer} THEN '+2 hours' ELSE '+1 hours' END)`;
}

/** Today's date (YYYY-MM-DD) on the shop's clock. */
export function skopjeToday(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Skopje", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Phone number reduced to digits with the Macedonian prefix unified, to recognise the same customer. */
export function phoneKeySql(column) {
  return `CASE
    WHEN REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '/', ''), '(', ''), ')', '') LIKE '+389%'
      THEN '0' || SUBSTR(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '/', ''), '(', ''), ')', ''), 5)
    WHEN REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '/', ''), '(', ''), ')', '') LIKE '00389%'
      THEN '0' || SUBSTR(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '/', ''), '(', ''), ')', ''), 6)
    ELSE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${column}, ' ', ''), '-', ''), '/', ''), '(', ''), ')', '')
  END`;
}
