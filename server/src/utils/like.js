// Search boxes use Prisma "contains", which MySQL runs as LIKE '%text%'. Prisma sends the
// text as a parameter (no SQL injection), but it does not escape LIKE's own wildcards,
// so a search for "%" or "_" matched every row (CC-58 F-03). This makes them plain text.
// MySQL's default LIKE escape character is the backslash.
function literal(text) {
  return String(text).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

module.exports = { literal };
