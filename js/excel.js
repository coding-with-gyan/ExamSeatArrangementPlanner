/**
 * excel.js — Excel File Upload & Import Module
 * ExamSeat Pro | BCA Final Year Project
 *
 * Uses SheetJS (xlsx) library for Excel parsing (loaded via CDN).
 * Features:
 *  - Drag & drop or browse to upload .xlsx / .xls files
 *  - Multi-sheet support with sheet selector
 *  - Smart auto-detection of column headers
 *  - Interactive column mapper with live preview
 *  - Duplicate roll-number detection
 *  - Template download (.xlsx)
 *  - Import with full validation & stats
 */

'use strict';

const ExcelImporter = {
  // ── State ─────────────────────────────────────────────────
  workbook: null,         // XLSX workbook object
  activeSheet: null,      // currently selected sheet name
  rawHeaders: [],         // raw header row from Excel
  rawRows: [],            // raw data rows (array of arrays)
  mappedData: [],         // [{roll,name,course,year,gender}] after mapping
  fileName: '',
  fileSize: 0,

  // Field definitions: key, label, required, aliases for auto-detection
  FIELDS: [
    {
      key: 'roll', label: 'Roll Number', required: true,
      aliases: ['roll','rollno','roll no','roll number','enrollment','enrollment no',
                'enroll','reg no','registration','regno','id','student id','roll_no']
    },
    {
      key: 'name', label: 'Student Name', required: true,
      aliases: ['name','student name','full name','studentname','fullname','student_name']
    },
    {
      key: 'course', label: 'Course / Branch', required: true,
      aliases: ['course','branch','department','dept','program','programme','stream','class']
    },
    {
      key: 'year', label: 'Year', required: false,
      aliases: ['year','yr','class year','study year','semester year']
    },
    {
      key: 'gender', label: 'Gender', required: false,
      aliases: ['gender','sex','m/f']
    },
    {
      key: 'email', label: 'Email', required: false,
      aliases: ['email','e-mail','mail','email id']
    },
  ],

  // ── Init ──────────────────────────────────────────────────
  init() {
    this.bindUploadZone();
    this.bindButtons();
  },

  // ── Modal open/close ──────────────────────────────────────
  openModal() {
    this.resetToStep1();
    Modal.open('modal-excel');
  },

  resetToStep1() {
    this.workbook = null;
    this.activeSheet = null;
    this.rawHeaders = [];
    this.rawRows = [];
    this.mappedData = [];
    this.fileName = '';

    document.getElementById('excel-step-1').classList.remove('hidden');
    document.getElementById('excel-step-2').classList.add('hidden');
    document.getElementById('excel-dropzone').classList.remove('has-file', 'drag-over');
    document.getElementById('excel-dropzone').querySelector('.dropzone-icon').textContent = '↑';
    document.getElementById('excel-dropzone').querySelector('.dropzone-title').textContent = 'Drag and drop your Excel file here';
    document.getElementById('excel-dropzone').querySelector('.dropzone-sub').textContent = 'Supports .xlsx and .xls files';
    document.getElementById('excel-file-input').value = '';
    document.getElementById('excel-import-btn').disabled = true;
    document.getElementById('excel-import-stats').innerHTML = '';
    document.getElementById('excel-preview-table').innerHTML = '';
  },

  // ── Drag & Drop + File Input ──────────────────────────────
  bindUploadZone() {
    const zone = document.getElementById('excel-dropzone');
    const fileInput = document.getElementById('excel-file-input');
    const browseBtn = document.getElementById('excel-browse-btn');

    if (browseBtn) {
      browseBtn.addEventListener('click', e => {
        e.stopPropagation();
        fileInput.click();
      });
    }

    zone.addEventListener('dragover', e => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file) this.handleFile(file);
    });

    fileInput.addEventListener('change', e => {
      const file = e.target.files[0];
      if (file) this.handleFile(file);
      e.target.value = '';
    });
  },

  bindButtons() {
    document.getElementById('btn-import-excel').onclick = () => this.openModal();
    document.getElementById('close-excel-modal').onclick = () => Modal.close('modal-excel');
    document.getElementById('excel-back-btn').onclick = () => this.resetToStep1();
    document.getElementById('excel-import-btn').onclick = () => this.doImport();
    document.getElementById('btn-download-template').onclick = () => this.downloadTemplate();
  },

  // ── File Handling ─────────────────────────────────────────
  handleFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls'].includes(ext)) {
      showToast('Invalid file type. Please upload an .xlsx or .xls file.', 'error');
      return;
    }

    this.fileName = file.name;
    this.fileSize = file.size;

    // Update dropzone visual feedback
    const zone = document.getElementById('excel-dropzone');
    zone.classList.add('has-file');
    zone.querySelector('.dropzone-icon').textContent = '✓';
    zone.querySelector('.dropzone-title').textContent = file.name;
    zone.querySelector('.dropzone-sub').textContent = `${(file.size / 1024).toFixed(1)} KB — Reading file…`;

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = new Uint8Array(e.target.result);
        this.workbook = XLSX.read(data, { type: 'array', cellText: true, cellDates: true });
        zone.querySelector('.dropzone-sub').textContent = `${(file.size / 1024).toFixed(1)} KB — ${this.workbook.SheetNames.length} sheet(s) found`;
        showToast(`File loaded: ${file.name}`, 'success', 2500);
        this.goToStep2();
      } catch (err) {
        showToast('Failed to read Excel file. Is it a valid .xlsx/.xls?', 'error');
        console.error('Excel read error:', err);
        this.resetToStep1();
      }
    };
    reader.onerror = () => { showToast('Error reading file.', 'error'); this.resetToStep1(); };
    reader.readAsArrayBuffer(file);
  },

  // ── Step 2: Column Mapping ────────────────────────────────
  goToStep2() {
    document.getElementById('excel-step-1').classList.add('hidden');
    document.getElementById('excel-step-2').classList.remove('hidden');

    this.activeSheet = this.workbook.SheetNames[0];
    this.loadSheet(this.activeSheet);
    this.renderSheetSelector();
    this.renderStep2();
  },

  loadSheet(sheetName) {
    this.activeSheet = sheetName;
    const ws = this.workbook.Sheets[sheetName];
    // Convert to array of arrays, raw
    const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });

    // Find first non-empty row as header
    let headerIdx = 0;
    for (let i = 0; i < Math.min(aoa.length, 5); i++) {
      if (aoa[i].some(c => c && c.toString().trim())) { headerIdx = i; break; }
    }

    this.rawHeaders = (aoa[headerIdx] || []).map(h => h ? h.toString().trim() : '');
    this.rawRows = aoa.slice(headerIdx + 1).filter(row => row.some(c => c && c.toString().trim()));
  },

  renderSheetSelector() {
    const row = document.getElementById('sheet-selector-row');
    if (this.workbook.SheetNames.length <= 1) { row.innerHTML = ''; return; }

    row.innerHTML = `<span class="sheet-selector-label">Sheet:</span>` +
      this.workbook.SheetNames.map(name =>
        `<button class="btn ${name === this.activeSheet ? 'btn-primary' : 'btn-secondary'} sheet-tab-btn" 
         data-sheet="${name}" style="padding:6px 14px;font-size:13px">${name}</button>`
      ).join('');

    row.querySelectorAll('.sheet-tab-btn').forEach(btn => {
      btn.onclick = () => {
        this.loadSheet(btn.dataset.sheet);
        this.renderSheetSelector();
        this.renderStep2();
      };
    });
  },

  // ── Auto-detect column mapping ────────────────────────────
  autoDetect() {
    const mapping = {};
    const usedIndices = new Set();

    this.FIELDS.forEach(field => {
      for (let i = 0; i < this.rawHeaders.length; i++) {
        if (usedIndices.has(i)) continue;
        const hNorm = this.rawHeaders[i].toLowerCase().replace(/[\s_\-\.]/g, '');
        const match = field.aliases.some(alias => {
          const aNorm = alias.replace(/[\s_\-\.]/g, '');
          return hNorm === aNorm || hNorm.includes(aNorm) || aNorm.includes(hNorm);
        });
        if (match) {
          mapping[field.key] = i;
          usedIndices.add(i);
          break;
        }
      }
    });
    return mapping;
  },

  renderStep2() {
    const detected = this.autoDetect();
    this.renderFileInfo();
    this.renderColMapper(detected);
    this.updatePreview(detected);
  },

  renderFileInfo() {
    document.getElementById('excel-file-info').innerHTML = `
      <div class="excel-file-icon">XLS</div>
      <div>
        <div class="excel-file-name">${this.fileName}</div>
        <div class="excel-file-meta">
          ${(this.fileSize / 1024).toFixed(1)} KB &nbsp;·&nbsp;
          Sheet: <strong>${this.activeSheet}</strong> &nbsp;·&nbsp;
          <strong>${this.rawRows.length}</strong> rows &nbsp;·&nbsp;
          <strong>${this.rawHeaders.length}</strong> columns
        </div>
      </div>
    `;
  },

  renderColMapper(detected) {
    const grid = document.getElementById('col-mapper-grid');
    const options = `<option value="">— Not mapped —</option>` +
      this.rawHeaders.map((h, i) => `<option value="${i}">${h || `Column ${i+1}`}</option>`).join('');

    grid.innerHTML = this.FIELDS.map(field => {
      const selVal = (detected[field.key] !== undefined) ? detected[field.key] : '';
      const isMapped = selVal !== '';
      return `<div class="col-mapper-field">
        <div class="col-mapper-field-label">
          ${field.label}
          ${field.required ? '<span class="col-mapper-required">*</span>' : ''}
        </div>
        <select class="col-mapper-select ${isMapped ? 'mapped' : (field.required ? 'missing' : '')}"
                id="col-map-${field.key}" data-field="${field.key}"
                onchange="ExcelImporter.onMapChange(this)">
          ${options.replace(`value="${selVal}"`, `value="${selVal}" selected`)}
        </select>
      </div>`;
    }).join('');
  },

  onMapChange(sel) {
    sel.classList.toggle('mapped', sel.value !== '');
    const field = this.FIELDS.find(f => f.key === sel.dataset.field);
    if (field && field.required) {
      sel.classList.toggle('missing', sel.value === '');
    }
    this.updatePreview(this.getCurrentMapping());
  },

  getCurrentMapping() {
    const mapping = {};
    this.FIELDS.forEach(field => {
      const sel = document.getElementById(`col-map-${field.key}`);
      if (sel && sel.value !== '') mapping[field.key] = parseInt(sel.value);
    });
    return mapping;
  },

  // ── Preview Table ─────────────────────────────────────────
  updatePreview(mapping) {
    const previewRows = this.rawRows.slice(0, 8);
    const allRows = this.rawRows;
    const existingRolls = new Set(State.students.map(s => s.roll.toLowerCase()));

    // Build mapped data for ALL rows
    this.mappedData = allRows.map((row, rowIdx) => {
      const obj = {};
      this.FIELDS.forEach(f => {
        if (mapping[f.key] !== undefined) {
          obj[f.key] = (row[mapping[f.key]] || '').toString().trim();
        } else {
          obj[f.key] = '';
        }
      });
      // Normalize year
      if (obj.year) obj.year = obj.year.replace(/\D/g, '') || '3';
      // Normalize gender
      if (obj.gender) {
        const g = obj.gender.toLowerCase();
        obj.gender = g.startsWith('f') ? 'Female' : g.startsWith('o') ? 'Other' : 'Male';
      } else {
        obj.gender = 'Male';
      }
      // Validation flags
      obj._rowIdx = rowIdx;
      obj._missingRoll = !obj.roll;
      obj._missingName = !obj.name;
      obj._missingCourse = !obj.course;
      obj._isDuplicate = obj.roll && existingRolls.has(obj.roll.toLowerCase());
      obj._isValid = obj.roll && obj.name && obj.course;
      return obj;
    }).filter(obj => obj.roll || obj.name); // skip completely empty rows

    const validCount = this.mappedData.filter(d => d._isValid && !d._isDuplicate).length;
    const dupCount = this.mappedData.filter(d => d._isDuplicate).length;
    const errorCount = this.mappedData.filter(d => !d._isValid).length;
    const totalRows = this.mappedData.length;

    // Stats
    document.getElementById('excel-import-stats').innerHTML = `
      <div class="stat-pill">
        <span class="stat-pill-num" style="color:var(--text-primary)">${totalRows}</span>
        <span class="stat-pill-label">Total Rows</span>
      </div>
      <div class="stat-pill">
        <span class="stat-pill-num" style="color:var(--success)">${validCount}</span>
        <span class="stat-pill-label">Will Import</span>
      </div>
      <div class="stat-pill">
        <span class="stat-pill-num" style="color:var(--warning)">${dupCount}</span>
        <span class="stat-pill-label">Duplicates (skipped)</span>
      </div>
      <div class="stat-pill">
        <span class="stat-pill-num" style="color:var(--danger)">${errorCount}</span>
        <span class="stat-pill-label">Errors</span>
      </div>
    `;

    // Preview count
    document.getElementById('excel-preview-count').textContent =
      `(showing first ${Math.min(previewRows.length, this.mappedData.length)} of ${this.mappedData.length} rows)`;

    // Build required field check
    const missingRequired = this.FIELDS
      .filter(f => f.required && mapping[f.key] === undefined)
      .map(f => f.label);

    if (missingRequired.length > 0) {
      document.getElementById('excel-preview-table').innerHTML = `
        <div class="excel-map-error">
          Please map these required columns: <strong>${missingRequired.join(', ')}</strong>
        </div>`;
      document.getElementById('excel-import-btn').disabled = true;
      return;
    }

    // Preview table
    const previewMapped = this.mappedData.slice(0, 8);
    let tableHtml = `<table>
      <thead><tr>
        <th>#</th><th>Status</th><th>Roll No</th><th>Name</th>
        <th>Course</th><th>Year</th><th>Gender</th>
        ${mapping.email !== undefined ? '<th>Email</th>' : ''}
      </tr></thead>
      <tbody>`;

    previewMapped.forEach((d, i) => {
      let status, statusClass;
      if (!d._isValid) {
        status = 'Error'; statusClass = 'td-err';
      } else if (d._isDuplicate) {
        status = 'Duplicate'; statusClass = 'td-err';
      } else {
        status = 'OK'; statusClass = 'td-ok';
      }

      tableHtml += `<tr>
        <td style="color:var(--text-muted)">${d._rowIdx + 1}</td>
        <td class="${statusClass}">${status}</td>
        <td class="td-roll">${d.roll || '<em style="color:var(--danger)">missing</em>'}</td>
        <td>${d.name || '<em style="color:var(--danger)">missing</em>'}</td>
        <td>${d.course || '<em style="color:var(--danger)">missing</em>'}</td>
        <td>${d.year || '—'}</td>
        <td>${d.gender}</td>
        ${mapping.email !== undefined ? `<td style="font-size:11px">${d.email || '—'}</td>` : ''}
      </tr>`;
    });

    tableHtml += `</tbody></table>`;
    document.getElementById('excel-preview-table').innerHTML = tableHtml;

    // Enable import button if there are valid rows
    document.getElementById('excel-import-btn').disabled = validCount === 0;
    if (validCount > 0) {
      document.getElementById('excel-import-btn').textContent = `Import ${validCount} Student${validCount !== 1 ? 's' : ''}`;
    } else {
      document.getElementById('excel-import-btn').textContent = 'Import Students';
    }
  },

  // ── Import ────────────────────────────────────────────────
  doImport() {
    const toImport = this.mappedData.filter(d => d._isValid && !d._isDuplicate);
    if (toImport.length === 0) {
      showToast('No valid new students to import.', 'warn');
      return;
    }

    let added = 0;
    toImport.forEach(d => {
      // Double-check for race condition duplicates
      if (!State.students.find(s => s.roll.toLowerCase() === d.roll.toLowerCase())) {
        State.students.push({
          id: uid(),
          roll: d.roll,
          name: d.name,
          course: d.course,
          year: d.year || '3',
          gender: d.gender,
          email: d.email || '',
        });
        added++;
      }
    });

    State.save();
    Modal.close('modal-excel');
    Students.render();
    Dashboard.render();

    const skipped = this.mappedData.length - added - this.mappedData.filter(d => !d._isValid).length;
    showToast(
      `Imported ${added} student${added !== 1 ? 's' : ''}${skipped > 0 ? `, ${skipped} duplicate(s) skipped` : ''}.`,
      'success', 4000
    );
  },

  // ── Template Download ─────────────────────────────────────
  downloadTemplate() {
    if (typeof XLSX === 'undefined') {
      showToast('SheetJS not loaded. Cannot generate template.', 'error');
      return;
    }

    const wb = XLSX.utils.book_new();
    const templateData = [
      // Header row
      ['Roll No', 'Student Name', 'Course', 'Year', 'Gender', 'Email'],
      // Example rows
      ['BCA2024001', 'Rahul Sharma', 'BCA', '3', 'Male', 'rahul@college.edu'],
      ['BCA2024002', 'Priya Singh', 'BCA', '3', 'Female', 'priya@college.edu'],
      ['BSC2024001', 'Arjun Verma', 'B.Sc CS', '3', 'Male', 'arjun@college.edu'],
      ['BSC2024002', 'Ananya Gupta', 'B.Sc CS', '2', 'Female', ''],
      ['BBA2024001', 'Chirag Patel', 'BBA', '1', 'Male', ''],
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);

    // Column widths
    ws['!cols'] = [
      { wch: 16 }, { wch: 22 }, { wch: 14 },
      { wch: 6 },  { wch: 10 }, { wch: 28 }
    ];

    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, 'ExamSeat_Student_Template.xlsx');
    showToast('Template downloaded.', 'success', 2500);
  }
};

// ── Wire up Excel importer after DOM is ready ──────────────
window.addEventListener('DOMContentLoaded', () => {
  // Wait for App.init to run first, then init ExcelImporter
  setTimeout(() => ExcelImporter.init(), 100);
});
