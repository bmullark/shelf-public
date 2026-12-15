// "Brian Mullark - Knee - Phase 2.xlsx" → "Knee - Phase 2". Coaching sheets are
// named "<Client> - <Programme…>"; drop the extension and the leading client name.
function defaultProgrammeName(filename) {
  const base = String(filename || '').replace(/\.[^.]+$/, '').trim();
  const parts = base.split(/\s+-\s+/);
  return (parts.length > 1 ? parts.slice(1).join(' - ') : base) || 'Imported programme';
}

module.exports = { defaultProgrammeName };
