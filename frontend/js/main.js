import { apiService } from './api.js';
import { computeAnalytics, renderAllCharts } from './charts.js';

const state = {
  students: [],
  filtered: [],
  currentPage: 1,
  pageSize: 12,
  search: '',
  branch: 'ALL',
  status: 'ALL',
  offerType: 'ALL'
};

// DOM Elements
const elements = {
  apiStatusDot: document.getElementById('apiStatusDot'),
  apiStatusText: document.getElementById('apiStatusText'),
  kpiPlacedCount: document.getElementById('kpiPlacedCount'),
  kpiPlacementRate: document.getElementById('kpiPlacementRate'),
  kpiUnplacedText: document.getElementById('kpiUnplacedText'),
  kpiAvgPackage: document.getElementById('kpiAvgPackage'),
  kpiMedianText: document.getElementById('kpiMedianText'),
  kpiTopBranch: document.getElementById('kpiTopBranch'),
  kpiMaxPackage: document.getElementById('kpiMaxPackage'),
  kpiTopCompany: document.getElementById('kpiTopCompany'),
  kpiCompanyCount: document.getElementById('kpiCompanyCount'),
  kpiCampusSplit: document.getElementById('kpiCampusSplit'),
  tableCountBadge: document.getElementById('tableCountBadge'),
  searchInput: document.getElementById('searchInput'),
  branchFilter: document.getElementById('branchFilter'),
  statusFilter: document.getElementById('statusFilter'),
  offerTypeFilter: document.getElementById('offerTypeFilter'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  studentsTableBody: document.getElementById('studentsTableBody'),
  paginationInfo: document.getElementById('paginationInfo'),
  prevPageBtn: document.getElementById('prevPageBtn'),
  nextPageBtn: document.getElementById('nextPageBtn'),
  studentModal: document.getElementById('studentModal'),
  modalTitle: document.getElementById('modalTitle'),
  studentForm: document.getElementById('studentForm'),
  editRecordId: document.getElementById('editRecordId'),
  studentIdInput: document.getElementById('studentIdInput'),
  studentNameInput: document.getElementById('studentNameInput'),
  branchInput: document.getElementById('branchInput'),
  cgpaInput: document.getElementById('cgpaInput'),
  placedInput: document.getElementById('placedInput'),
  offerTypeInput: document.getElementById('offerTypeInput'),
  companyInput: document.getElementById('companyInput'),
  packageInput: document.getElementById('packageInput'),
  formErrorText: document.getElementById('formErrorText'),
  toastContainer: document.getElementById('toastContainer')
};

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  elements.toastContainer.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
}

function updateStatusBanner() {
  if (apiService.isBackendConnected) {
    elements.apiStatusDot.className = 'status-dot connected';
    elements.apiStatusText.textContent = 'Connected to Node.js / Express REST API';
  } else {
    elements.apiStatusDot.className = 'status-dot fallback';
    elements.apiStatusText.textContent = 'Standalone Browser Mode (Synced to LocalStorage • Ready for Express API)';
  }
}

function updateKPIs(analytics) {
  elements.kpiPlacedCount.textContent = `${analytics.placedCount} / ${analytics.total} Placed`;
  elements.kpiPlacementRate.textContent = `${analytics.placementRate.toFixed(1)}%`;
  elements.kpiUnplacedText.textContent = `${analytics.unplacedCount} students currently seeking offers`;

  elements.kpiAvgPackage.innerHTML = `${analytics.avgPackage.toFixed(2)} <small>LPA</small>`;
  elements.kpiMedianText.textContent = `Median package: ${analytics.medianPackage.toFixed(2)} LPA`;

  elements.kpiMaxPackage.innerHTML = `${analytics.maxPackage.toFixed(1)} <small>LPA</small>`;
  if (analytics.topStudent) {
    elements.kpiTopBranch.textContent = analytics.topStudent.branch;
    elements.kpiTopCompany.textContent = `${analytics.topStudent.name} • ${analytics.topStudent.company}`;
  } else {
    elements.kpiTopBranch.textContent = '-';
    elements.kpiTopCompany.textContent = 'No placements recorded';
  }

  elements.kpiCompanyCount.innerHTML = `${analytics.companyCount} <small>Companies</small>`;
  elements.kpiCampusSplit.textContent = `${analytics.onCampus} On-Campus • ${analytics.offCampus} Off-Campus`;
}

function applyFilters() {
  const query = state.search.trim().toLowerCase();
  state.filtered = state.students.filter((s) => {
    const matchesSearch =
      !query ||
      s.name.toLowerCase().includes(query) ||
      s.student_id.toLowerCase().includes(query) ||
      (s.company && s.company.toLowerCase().includes(query));
    const matchesBranch = state.branch === 'ALL' || s.branch === state.branch;
    const matchesStatus = state.status === 'ALL' || s.placed === state.status;
    const matchesOffer = state.offerType === 'ALL' || s.offer_type === state.offerType;
    return matchesSearch && matchesBranch && matchesStatus && matchesOffer;
  });

  state.currentPage = 1;
  renderTable();
}

function renderTable() {
  const totalFiltered = state.filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / state.pageSize));
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageItems = state.filtered.slice(startIdx, startIdx + state.pageSize);

  elements.tableCountBadge.textContent = `Showing ${totalFiltered} of ${state.students.length} students`;
  elements.paginationInfo.textContent = `Page ${state.currentPage} of ${totalPages}`;
  elements.prevPageBtn.disabled = state.currentPage <= 1;
  elements.nextPageBtn.disabled = state.currentPage >= totalPages;

  if (pageItems.length === 0) {
    elements.studentsTableBody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align:center; padding: 2rem; color: var(--text-muted);">
          No student placement records match your active filters.
        </td>
      </tr>
    `;
    return;
  }

  elements.studentsTableBody.innerHTML = pageItems
    .map(
      (s) => `
      <tr>
        <td><strong>${escapeHtml(s.student_id)}</strong></td>
        <td>${escapeHtml(s.name)}</td>
        <td><span class="branch-tag">${escapeHtml(s.branch)}</span></td>
        <td>${Number(s.cgpa).toFixed(2)}</td>
        <td>
          <span class="status-pill ${s.placed === 'Yes' ? 'status-yes' : 'status-no'}">
            ${s.placed === 'Yes' ? 'Placed' : 'Unplaced'}
          </span>
        </td>
        <td>${escapeHtml(s.placed === 'Yes' ? s.company || '-' : '-')}</td>
        <td>${s.placed === 'Yes' ? `<strong>${Number(s.package_lpa).toFixed(2)}</strong>` : '-'}</td>
        <td>${escapeHtml(s.placed === 'Yes' ? s.offer_type || 'On-Campus' : 'None')}</td>
        <td class="text-right">
          <div class="action-btns">
            <button type="button" class="icon-btn edit" data-action="edit" data-id="${escapeHtml(s.student_id)}">Edit</button>
            <button type="button" class="icon-btn delete" data-action="delete" data-id="${escapeHtml(s.student_id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function refreshDashboard() {
  const analytics = computeAnalytics(state.students);
  updateKPIs(analytics);
  renderAllCharts(analytics);
  applyFilters();
}

function openModal(student = null) {
  elements.formErrorText.textContent = '';
  if (student) {
    elements.modalTitle.textContent = `Edit Record • ${student.student_id}`;
    elements.editRecordId.value = student.student_id;
    elements.studentIdInput.value = student.student_id;
    elements.studentIdInput.disabled = true;
    elements.studentNameInput.value = student.name;
    elements.branchInput.value = student.branch;
    elements.cgpaInput.value = student.cgpa;
    elements.placedInput.value = student.placed;
    elements.offerTypeInput.value = student.offer_type || 'On-Campus';
    elements.companyInput.value = student.company === '-' ? '' : student.company;
    elements.packageInput.value = student.package_lpa || '';
  } else {
    elements.modalTitle.textContent = 'Add Student Placement Record';
    elements.editRecordId.value = '';
    elements.studentForm.reset();
    elements.studentIdInput.disabled = false;
    elements.studentIdInput.value = `STU${1001 + state.students.length}`;
  }
  togglePlacedFields();
  elements.studentModal.classList.add('open');
}

function closeModal() {
  elements.studentModal.classList.remove('open');
}

function togglePlacedFields() {
  const isPlaced = elements.placedInput.value === 'Yes';
  elements.companyInput.disabled = !isPlaced;
  elements.packageInput.disabled = !isPlaced;
  elements.offerTypeInput.disabled = !isPlaced;
  if (!isPlaced) {
    elements.offerTypeInput.value = 'None';
  } else if (elements.offerTypeInput.value === 'None') {
    elements.offerTypeInput.value = 'On-Campus';
  }
}

function exportToCsv() {
  const headers = ['student_id', 'name', 'branch', 'cgpa', 'placed', 'company', 'package_lpa', 'offer_type'];
  const rows = state.students.map((s) =>
    headers.map((h) => `"${String(s[h] ?? '').replace(/"/g, '""')}"`).join(',')
  );
  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'placement_data.csv';
  link.click();
  URL.revokeObjectURL(url);
  showToast('Exported placement_data.csv successfully!', 'success');
}

function bindEvents() {
  // Mobile menu
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  mobileMenuBtn?.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
  });

  // Filters & search
  elements.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    applyFilters();
  });
  elements.branchFilter.addEventListener('change', (e) => {
    state.branch = e.target.value;
    applyFilters();
  });
  elements.statusFilter.addEventListener('change', (e) => {
    state.status = e.target.value;
    applyFilters();
  });
  elements.offerTypeFilter.addEventListener('change', (e) => {
    state.offerType = e.target.value;
    applyFilters();
  });
  elements.clearFiltersBtn.addEventListener('click', () => {
    state.search = '';
    state.branch = 'ALL';
    state.status = 'ALL';
    state.offerType = 'ALL';
    elements.searchInput.value = '';
    elements.branchFilter.value = 'ALL';
    elements.statusFilter.value = 'ALL';
    elements.offerTypeFilter.value = 'ALL';
    applyFilters();
  });

  // Pagination
  elements.prevPageBtn.addEventListener('click', () => {
    if (state.currentPage > 1) {
      state.currentPage--;
      renderTable();
    }
  });
  elements.nextPageBtn.addEventListener('click', () => {
    const totalPages = Math.ceil(state.filtered.length / state.pageSize);
    if (state.currentPage < totalPages) {
      state.currentPage++;
      renderTable();
    }
  });

  // Table Edit / Delete delegation
  elements.studentsTableBody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === 'edit') {
      const student = state.students.find((s) => s.student_id === id);
      if (student) openModal(student);
    } else if (action === 'delete') {
      if (!confirm(`Delete placement record for ${id}?`)) return;
      try {
        await apiService.deleteStudent(id);
        state.students = state.students.filter((s) => s.student_id !== id);
        refreshDashboard();
        showToast(`Deleted record ${id}.`, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  });

  // Modal & CRUD Form
  document.getElementById('openAddModalBtn').addEventListener('click', () => openModal());
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
  elements.placedInput.addEventListener('change', togglePlacedFields);

  elements.studentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    elements.formErrorText.textContent = '';

    const student_id = elements.studentIdInput.value.trim();
    const name = elements.studentNameInput.value.trim();
    const branch = elements.branchInput.value;
    const cgpa = parseFloat(elements.cgpaInput.value);
    const placed = elements.placedInput.value;
    const company = placed === 'Yes' ? elements.companyInput.value.trim() : '-';
    const package_lpa = placed === 'Yes' ? parseFloat(elements.packageInput.value) : 0;
    const offer_type = placed === 'Yes' ? elements.offerTypeInput.value : 'None';

    if (!student_id || !name) {
      elements.formErrorText.textContent = 'Student ID and Full Name are required.';
      return;
    }
    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      elements.formErrorText.textContent = 'Please enter a valid CGPA between 0.0 and 10.0.';
      return;
    }
    if (placed === 'Yes' && (!company || isNaN(package_lpa) || package_lpa <= 0)) {
      elements.formErrorText.textContent = 'Placed students require a valid company name and package (LPA).';
      return;
    }

    const payload = { student_id, name, branch, cgpa, placed, company, package_lpa, offer_type };
    const editId = elements.editRecordId.value;

    try {
      if (editId) {
        const updated = await apiService.updateStudent(editId, payload);
        const idx = state.students.findIndex((s) => s.student_id === editId);
        if (idx !== -1) state.students[idx] = updated;
        showToast(`Updated record for ${name}.`, 'success');
      } else {
        const created = await apiService.createStudent(payload);
        state.students.unshift(created);
        showToast(`Added record for ${name}.`, 'success');
      }
      closeModal();
      refreshDashboard();
    } catch (err) {
      elements.formErrorText.textContent = err.message;
    }
  });

  // Export & Reset
  document.getElementById('exportCsvBtn').addEventListener('click', exportToCsv);
  document.getElementById('resetDataBtn').addEventListener('click', async () => {
    if (!confirm('Restore the default 60-student placement dataset?')) return;
    state.students = await apiService.resetDataset();
    refreshDashboard();
    showToast('Dataset restored to default 60 records.', 'success');
  });
}

async function init() {
  bindEvents();
  try {
    state.students = await apiService.fetchStudents();
    updateStatusBanner();
    refreshDashboard();
  } catch (err) {
    showToast('Error loading placement records.', 'error');
  }
}

init();
