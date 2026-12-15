const { workbookToSheets } = require('../utils/programmeSheet/workbookToSheets');
const { parseProgrammeSheets } = require('../utils/programmeSheet/parseProgrammeSheets');
const { importProgramme } = require('../utils/programmeSheet/importProgramme');
const { defaultProgrammeName } = require('../utils/programmeSheet/programmeName');

// POST /programmes/import (multipart `file`) — ?dryRun=true returns the preview only.
const importProgrammeSheet = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Upload an .xlsx file in the "file" field' });

    let sheets;
    try {
      sheets = await workbookToSheets(req.file.buffer);
    } catch {
      return res.status(400).json({ error: 'Could not read the spreadsheet — is it a valid .xlsx file?' });
    }

    const parsed = parseProgrammeSheets(sheets);
    const name = (req.body.name && req.body.name.trim()) || defaultProgrammeName(req.file.originalname);
    if (parsed.sessions.length === 0) {
      return res.status(422).json({ error: 'No sessions found in the spreadsheet', skippedSheets: parsed.skippedSheets });
    }
    if (req.query.dryRun === 'true') return res.json({ name, preview: parsed });

    const result = await importProgramme(parsed, { ownerId: req.user._id, name });
    if (result.existing) {
      return res.status(409).json({ error: `You already have a programme called "${name}"`, list: result.list });
    }
    res.status(201).json({
      name,
      list: result.list,
      sessions: result.sessions,
      exercises: result.exercises,
      createdExercises: result.createdExercises,
      skippedSheets: parsed.skippedSheets,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { importProgrammeSheet };
