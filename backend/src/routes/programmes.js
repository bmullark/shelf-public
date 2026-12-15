const express = require('express');
const multer = require('multer');
const { authenticate } = require('../middleware/auth');
const { listProgrammes } = require('../controllers/trainerProgrammeController');
const { importProgrammeSheet } = require('../controllers/programmeImportController');

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype === XLSX_MIME || /\.xlsx$/i.test(file.originalname);
    cb(ok ? null : Object.assign(new Error('Only .xlsx files are supported'), { statusCode: 400 }), ok);
  },
});

const router = express.Router();
router.use(authenticate);

router.get('/', listProgrammes);
router.post('/import', upload.single('file'), importProgrammeSheet);

module.exports = router;
