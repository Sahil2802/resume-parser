/* ── Element refs ─────────────────────────────────────────────────────────── */
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileBar = document.getElementById('file-bar');
const fileNameLabel = document.getElementById('file-name-label');
const fileSizeLabel = document.getElementById('file-size-label');
const removeBtn = document.getElementById('remove-btn');
const parseBtn = document.getElementById('parse-btn');
const btnText = document.getElementById('btn-text');
const spinner = document.getElementById('spinner');
const resultsSection = document.getElementById('results-section');
const uploadSection = document.getElementById('upload-section');
const errorBanner = document.getElementById('error-banner');
const errorMessage = document.getElementById('error-message');
const textPreview = document.getElementById('text-preview');
const progressBar = document.getElementById('progress-bar');
const gaugePct = document.getElementById('gauge-pct');
const gaugeHint = document.getElementById('gauge-hint');
const statFormat = document.getElementById('stat-format');
const statPages = document.getElementById('stat-pages');
const statChars = document.getElementById('stat-chars');
const statWords = document.getElementById('stat-words');
const copyBtn = document.getElementById('copy-btn');
const newUploadBtn = document.getElementById('new-upload-btn');
const jdInput = document.getElementById('jd-input');
const statAts = document.getElementById('stat-ats');

let selectedFile = null;

/* ── Helpers ──────────────────────────────────────────────────────────────── */
function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function getHint(pct) {
    if (pct >= 80) return '✅ High confidence – text extracted cleanly.';
    if (pct >= 50) return '⚠️ Moderate confidence – document may contain images or mixed content.';
    return '❌ Low confidence – heavily formatted or scanned document.';
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorBanner.classList.remove('hidden');
    setTimeout(() => errorBanner.classList.add('hidden'), 6000);
}

function hideError() {
    errorBanner.classList.add('hidden');
}

/* ── File Selection ───────────────────────────────────────────────────────── */
function selectFile(file) {
    if (!file) return;
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type)) {
        showError('Unsupported file type. Please upload a PDF or DOCX file.');
        return;
    }
    if (file.size > 10 * 1024 * 1024) {
        showError('File too large. Maximum allowed size is 10 MB.');
        return;
    }
    selectedFile = file;
    fileNameLabel.textContent = file.name;
    fileSizeLabel.textContent = formatBytes(file.size);
    fileBar.classList.remove('hidden');
    parseBtn.disabled = false;
    hideError();
}

dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });
fileInput.addEventListener('change', (e) => selectFile(e.target.files[0]));

/* ── Drag & Drop ──────────────────────────────────────────────────────────── */
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragging');
});
['dragleave', 'dragend', 'drop'].forEach((evt) =>
    dropZone.addEventListener(evt, () => dropZone.classList.remove('dragging'))
);
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    selectFile(e.dataTransfer.files[0]);
});

/* ── Remove File ──────────────────────────────────────────────────────────── */
removeBtn.addEventListener('click', () => {
    selectedFile = null;
    fileInput.value = '';
    fileBar.classList.add('hidden');
    parseBtn.disabled = true;
});

/* ── Parse ────────────────────────────────────────────────────────────────── */
parseBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    // Loading state
    btnText.textContent = 'Parsing…';
    spinner.classList.remove('hidden');
    parseBtn.disabled = true;
    hideError();

    const formData = new FormData();
    formData.append('resume', selectedFile);
    if (jdInput.value.trim()) {
        formData.append('jobDescription', jdInput.value.trim());
    }

    try {
        const res = await fetch('/upload', { method: 'POST', body: formData });
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Server error');

        // Populate stats
        statFormat.textContent = data.format;
        statPages.textContent = data.pages ?? '—';
        statChars.textContent = data.text.length.toLocaleString();
        statWords.textContent = data.text.split(/\s+/).filter(Boolean).length.toLocaleString();
        statAts.textContent = data.atsScore !== null ? data.atsScore + '%' : '—';

        // Percentage bar – animate after short delay
        setTimeout(() => {
            progressBar.style.width = data.percentage + '%';
            gaugePct.textContent = data.percentage + '%';
            gaugeHint.textContent = getHint(data.percentage);
        }, 100);

        // Text preview
        textPreview.textContent = data.text || '(No readable text found in document)';

        // Show results, hide upload
        uploadSection.classList.add('hidden');
        resultsSection.classList.remove('hidden');
    } catch (err) {
        showError(err.message);
    } finally {
        btnText.textContent = 'Parse Resume';
        spinner.classList.add('hidden');
        parseBtn.disabled = false;
    }
});

/* ── Copy Text ────────────────────────────────────────────────────────────── */
copyBtn.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(textPreview.textContent);
        copyBtn.textContent = '✓ Copied!';
        setTimeout(() => {
            copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
        }, 2000);
    } catch {
        showError('Could not copy text to clipboard.');
    }
});

/* ── New Upload ───────────────────────────────────────────────────────────── */
newUploadBtn.addEventListener('click', () => {
    selectedFile = null;
    fileInput.value = '';
    jdInput.value = '';
    fileBar.classList.add('hidden');
    parseBtn.disabled = true;
    progressBar.style.width = '0%';
    gaugePct.textContent = '0%';
    gaugeHint.textContent = '';
    textPreview.textContent = '';
    resultsSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
});
