const API = 'http://localhost:8080/api';

// ── NAVIGATION ──
document.querySelectorAll('.nav-item[data-page]').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const page = link.dataset.page;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    link.classList.add('active');
    document.getElementById('page-' + page).classList.add('active');
    loadPage(page);
  });
});

function loadPage(page) {
  if (page === 'dashboard') loadDashboard();
  else if (page === 'teachers') loadTeachers();
  else if (page === 'subjects') loadSubjects();
  else if (page === 'courses') loadCourses();
  else if (page === 'timeslots') loadSlots();
  else if (page === 'timetables') loadTimetables();
}

// ── DASHBOARD ──
async function loadDashboard() {
  try {
    const stats = await fetch(`${API}/timetables/stats`).then(r => r.json());
    document.getElementById('count-teachers').textContent = stats.teachers ?? 0;
    document.getElementById('count-subjects').textContent = stats.subjects ?? 0;
    document.getElementById('count-courses').textContent = stats.courses ?? 0;
    document.getElementById('count-timetables').textContent = stats.timetables ?? 0;
  } catch { /* backend not running */ }
}

// ── TEACHERS ──
async function loadTeachers() {
  const data = await apiFetch('/teachers');
  const tbody = document.getElementById('teachers-tbody');
  tbody.innerHTML = data.length ? data.map(t => `
    <tr>
      <td>${t.name}</td>
      <td>${t.email}</td>
      <td>${t.department || '—'}</td>
      <td><button class="btn-delete" onclick="deleteItem('/teachers/${t.id}', loadTeachers)">🗑️</button></td>
    </tr>`).join('') : emptyRow(4);
}

async function saveTeacher(e) {
  e.preventDefault();
  await apiFetch('/teachers', 'POST', {
    name: val('t-name'), email: val('t-email'), department: val('t-dept')
  });
  closeModal('teacher-modal');
  resetForm(['t-name','t-email','t-dept']);
  loadTeachers();
}

// ── SUBJECTS ──
async function loadSubjects() {
  const data = await apiFetch('/subjects');
  const tbody = document.getElementById('subjects-tbody');
  tbody.innerHTML = data.length ? data.map(s => `
    <tr>
      <td>${s.name}</td>
      <td>${s.code}</td>
      <td>${s.weeklyLectures}</td>
      <td><span class="badge ${s.type === 'THEORY' ? 'badge-theory' : 'badge-practical'}">${s.type}</span></td>
      <td><button class="btn-delete" onclick="deleteItem('/subjects/${s.id}', loadSubjects)">🗑️</button></td>
    </tr>`).join('') : emptyRow(5);
}

async function saveSubject(e) {
  e.preventDefault();
  await apiFetch('/subjects', 'POST', {
    name: val('s-name'), code: val('s-code'),
    weeklyLectures: parseInt(val('s-lectures')), type: val('s-type')
  });
  closeModal('subject-modal');
  resetForm(['s-name','s-code','s-lectures']);
  loadSubjects();
}

// ── COURSES ──
async function loadCourses() {
  const data = await apiFetch('/courses');
  const tbody = document.getElementById('courses-tbody');
  tbody.innerHTML = data.length ? data.map(c => `
    <tr>
      <td>${c.name}</td>
      <td>${c.code}</td>
      <td><div class="tags">${(c.subjects || []).map(s => `<span class="tag">${s.code}</span>`).join('')}</div></td>
      <td><button class="btn-delete" onclick="deleteItem('/courses/${c.id}', loadCourses)">🗑️</button></td>
    </tr>`).join('') : emptyRow(4);
}

async function openCourseModal() {
  const subjects = await apiFetch('/subjects');
  const container = document.getElementById('subject-checkboxes');
  container.innerHTML = subjects.length
    ? subjects.map(s => `
        <label>
          <input type="checkbox" value="${s.id}"/>
          ${s.name} (${s.code})
        </label>`).join('')
    : '<span style="color:#94a3b8;font-size:13px">No subjects added yet</span>';
  openModal('course-modal');
}

async function saveCourse(e) {
  e.preventDefault();
  const checked = [...document.querySelectorAll('#subject-checkboxes input:checked')];
  await apiFetch('/courses', 'POST', {
    name: val('c-name'), code: val('c-code'),
    subjects: checked.map(cb => ({ id: parseInt(cb.value) }))
  });
  closeModal('course-modal');
  resetForm(['c-name','c-code']);
  loadCourses();
}

// Override Add Course button to load subjects first
document.querySelector('[onclick="openModal(\'course-modal\')"]')
  ?.setAttribute('onclick', 'openCourseModal()');

// ── TIME SLOTS ──
async function loadSlots() {
  const data = await apiFetch('/timeslots');
  const tbody = document.getElementById('slots-tbody');
  tbody.innerHTML = data.length ? data.map(s => `
    <tr>
      <td>${s.day}</td>
      <td>${s.type === 'BREAK' ? '—' : s.period}</td>
      <td>${s.startTime}</td>
      <td>${s.endTime}</td>
      <td><span class="badge ${s.type === 'BREAK' ? 'badge-break' : 'badge-lecture'}">${s.type}</span></td>
      <td><button class="btn-delete" onclick="deleteItem('/timeslots/${s.id}', loadSlots)">🗑️</button></td>
    </tr>`).join('') : emptyRow(6);
}

async function saveSlot(e) {
  e.preventDefault();
  await apiFetch('/timeslots', 'POST', {
    day: val('sl-day'), period: parseInt(val('sl-period')) || 0,
    startTime: val('sl-start'), endTime: val('sl-end'), type: val('sl-type')
  });
  closeModal('slot-modal');
  loadSlots();
}

async function autoGenerateSlots() {
  if (!confirm('This will replace all existing time slots. Continue?')) return;
  await apiFetch('/timeslots/auto-generate', 'POST');
  loadSlots();
}

// ── GENERATE ──
async function generateTimetable() {
  const msg = document.getElementById('generate-msg');
  msg.textContent = 'Generating...';
  try {
    const result = await apiFetch('/timetables/generate', 'POST');
    msg.textContent = `✅ Generated ${result.length} timetable entries successfully!`;
  } catch {
    msg.textContent = '❌ Generation failed. Make sure courses, subjects, teachers and time slots exist.';
    msg.style.color = '#dc2626';
  }
}

// ── TIMETABLES ──
async function loadTimetables() {
  const data = await apiFetch('/timetables');
  const container = document.getElementById('timetables-content');

  if (!data.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📅</div>
        <p>No timetables generated yet</p>
        <span>Go to Generate page to create a timetable</span>
      </div>`;
    return;
  }

  // Group by course
  const byCourse = {};
  data.forEach(t => {
    const key = t.course?.name || 'Unknown';
    if (!byCourse[key]) byCourse[key] = [];
    byCourse[key].push(t);
  });

  const days = ['Monday','Tuesday','Wednesday','Thursday','Friday'];

  container.innerHTML = Object.entries(byCourse).map(([course, entries]) => {
    // Group by time slot
    const bySlot = {};
    entries.forEach(e => {
      const slotKey = `${e.timeSlot?.startTime}–${e.timeSlot?.endTime}`;
      if (!bySlot[slotKey]) bySlot[slotKey] = {};
      bySlot[slotKey][e.timeSlot?.day] = e;
    });

    const rows = Object.entries(bySlot).map(([time, dayMap]) => `
      <tr>
        <td><strong>${time}</strong></td>
        ${days.map(d => {
          const e = dayMap[d];
          return e
            ? `<td><div class="slot-cell">${e.subject?.code || ''}</div>
                   <div class="slot-teacher">${e.teacher?.name || ''}</div></td>`
            : '<td>—</td>';
        }).join('')}
      </tr>`).join('');

    return `
      <div class="timetable-section">
        <h3>📋 ${course}</h3>
        <div class="timetable-grid">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                ${days.map(d => `<th>${d}</th>`).join('')}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }).join('');
}

// ── HELPERS ──
async function apiFetch(path, method = 'GET', body = null) {
  try {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API + path, opts);
    if (!res.ok) throw new Error(res.statusText);
    const text = await res.text();
    return text ? JSON.parse(text) : [];
  } catch (err) {
    console.error('API error:', err);
    return [];
  }
}

function val(id) { return document.getElementById(id)?.value || ''; }

function resetForm(ids) { ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; }); }

function emptyRow(cols) {
  return `<tr><td colspan="${cols}" style="text-align:center;color:#94a3b8;padding:32px">No data found</td></tr>`;
}

function deleteItem(path, reload) {
  if (!confirm('Delete this item?')) return;
  apiFetch(path, 'DELETE').then(reload);
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function closeModalOutside(e, id) { if (e.target.id === id) closeModal(id); }

// ── INIT ──
loadDashboard();
