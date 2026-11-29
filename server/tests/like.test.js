// CC-58 F-03: search text is matched as plain text, never as LIKE wildcards.
const { literal } = require('../src/utils/like');

describe('literal', () => {
  it('escapes the LIKE wildcards and the escape character', () => {
    expect(literal('%')).toBe('\\%');
    expect(literal('_')).toBe('\\_');
    expect(literal('a\\b')).toBe('a\\\\b');
    expect(literal('100%_done')).toBe('100\\%\\_done');
  });

  it('leaves normal text, quotes and SQL words alone (they are parameters already)', () => {
    expect(literal('Perera')).toBe('Perera');
    expect(literal("' OR '1'='1")).toBe("' OR '1'='1");
  });
});
