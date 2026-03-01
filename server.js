const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const { parsePDF, parseDOCX, calculateATSScore } = require('./parser');

const app = express();
const PORT = 3000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Multer – in-memory storage ────────────────────────────────────────────────
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
    fileFilter: (_req, file, cb) => {
        const allowed = [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];
        if (allowed.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Only PDF and DOCX files are supported.'));
        }
    },
});

// ── Upload + Parse Route ──────────────────────────────────────────────────────
app.post('/upload', upload.single('resume'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    try {
        let result;
        const mime = req.file.mimetype;

        if (mime === 'application/pdf') {
            result = await parsePDF(req.file.buffer);
        } else {
            result = await parseDOCX(req.file.buffer);
        }


        const atsScore = req.body.jobDescription
            ? calculateATSScore(result.text, req.body.jobDescription)
            : null;

        return res.json({
            filename: req.file.originalname,
            size: req.file.size,
            ...result,
            atsScore
        });
    } catch (err) {
        console.error('Parsing error:', err);
        return res.status(500).json({ error: 'Failed to parse the document. ' + err.message });
    }
});

// ── Error Handler ─────────────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
    res.status(400).json({ error: err.message });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`✅  Resume Parser running at http://localhost:${PORT}`);
});
