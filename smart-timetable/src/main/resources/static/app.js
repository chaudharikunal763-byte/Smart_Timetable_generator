const API = '/api';
const APP_PAGES = ['dashboard', 'teachers', 'subjects', 'courses', 'timeslots', 'assign', 'generate', 'users', 'timetables'];
const ADMIN_ONLY_PAGES = ['teachers', 'subjects', 'courses', 'timeslots', 'assign', 'generate', 'users'];

function showToast(message, type = 'success') {
  const existing = document.getElementById('toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.textContent = message;
  toast.style.cssText = `
    position:fixed; bottom:24px; right:24px; z-index:9999;
    padding:12px 20px; border-radius:10px; font-size:14px; font-weight:600;
    color:#fff; box-shadow:0 4px 20px rgba(0,0,0,0.2);
    background:${type === 'error' ? '#ef4444' : type === 'warn' ? '#f59e0b' : '#22c55e'};
    animation:slideIn 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

const token = localStorage.getItem('token');
const role = localStorage.getItem('role');
const username = localStorage.getItem('username');
const courseId = localStorage.getItem('courseId');
const courseName = localStorage.getItem('courseName');

if (!token) {
  window.location.href = '/login';
} else {
  setTimeout(() => {
    fetch('/api/auth/verify', { headers: { Authorization: 'Bearer ' + token } })
      .then(res => {
        if (res.status === 401) {
          localStorage.clear();
          window.location.href = '/login';
        }
      })
      .catch(() => {});
  }, 500);
}

document.getElementById('user-name').textContent = username || 'User';
document.getElementById('user-role').textContent = role || '';
document.getElementById('user-avatar').textContent = (username || 'U')[0].toUpperCase();

if (role !== 'ADMIN') {
  document.querySelectorAll('.admin-only').forEach(el => el.classList.add('hidden'));
}

function getDefaultPage() {
  return role === 'ADMIN' ? 'dashboard' : 'timetables';
}

function getPageFromLocation() {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (APP_PAGES.includes(path)) return path;
  const hash = window.location.hash.replace('#', '');
  if (APP_PAGES.includes(hash)) return hash;
  return getDefaultPage();
}

function updateBrowserRoute(page, replace = false) {
  const route = '/' + page;
  if (replace) {
    window.history.replaceState({ page }, '', route);
  } else {
    window.history.pushState({ page }, '', route);
  }
}

function normalizePage(page) {
  if (!document.getElementById('page-' + page)) return getDefaultPage();
  if (role !== 'ADMIN' && ADMIN_ONLY_PAGES.includes(page)) return 'timetables';
  return page;
}

function activatePage(page, updateUrl = false) {
  const safePage = normalizePage(page);
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const link = document.querySelector(`.nav-item[data-page="${safePage}"]`);
  if (link) link.classList.add('active');
  const pageEl = document.getElementById('page-' + safePage);
  if (pageEl) pageEl.classList.add('active');
  if (updateUrl) updateBrowserRoute(safePage);
  loadPage(safePage);
}

function syncPageWithLocation(replace = false) {
  const page = normalizePage(getPageFromLocation());
  activatePage(page);
  updateBrowserRoute(page, replace);
}

document.querySelectorAll('.nav-item[data-page]').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    activatePage(link.dataset.page, true);
  });
});

window.addEventListener('popstate', () => syncPageWithLocation(true));
window.addEventListener('hashchange', () => syncPageWithLocation(true));
syncPageWithLocation(true);

function signOut() {
  if (!confirm('Are you sure you want to sign out?')) return;
  fetch('/api/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  }).finally(() => {
    localStorage.clear();
    window.location.href = '/login';
  });
}

function loadPage(page) {
  if (page === 'dashboard') loadDashboard();
  else if (page === 'teachers') loadTeachers();
  else if (page === 'subjects') loadSubjects();
  else if (page === 'courses') loadCourses();
  else if (page === 'timeslots') loadSlots();
  else if (page === 'generate') loadGenerate();
  else if (page === 'assign') loadAssignments();
  else if (page === 'users') loadUsers();
  else if (page === 'timetables') loadTimetables();
}

async function loadUsers() {
  const data = await apiFetch('/auth/users');
  const tbody = document.getElementById('users-tbody');
  const currentUser = localStorage.getItem('username');
  if (!tbody || !data) return;

  const roleIcons = { ADMIN: 'Admin', TEACHER: 'Teacher', STUDENT: 'Student' };
  const roleBadge = { ADMIN: 'badge-theory', TEACHER: 'badge-assign', STUDENT: 'badge-practical' };

  tbody.innerHTML = data.length ? data.map(u => `
    <tr>
      <td><strong>${u.username}</strong>${u.username === currentUser ? ' <span style="font-size:11px;color:#6366f1">(you)</span>' : ''}</td>
      <td><span class="badge ${roleBadge[u.role] || 'badge-lecture'}">${roleIcons[u.role] || u.role}</span></td>
      <td>${u.courseName || '&mdash;'}</td>
      <td>
        ${u.role === 'STUDENT' ? `<button class="btn-edit" onclick="openAssignUserCourseModal(${u.id}, '${u.username}', ${u.courseId ?? 'null'})">Assign Course</button>` : ''}
        ${u.username !== currentUser ? `<button class="btn-delete" onclick="deleteUser(${u.id}, '${u.username}')">Delete</button>` : '<span style="color:#94a3b8;font-size:12px">&mdash;</span>'}
      </td>
    </tr>`).join('') : emptyRow(4);
}

async function deleteUser(id, usernameToDelete) {
  if (!confirm(`Delete user "${usernameToDelete}"? This cannot be undone.`)) return;
  const res = await apiFetch(`/auth/users/${id}`, 'DELETE');
  if (res === null) return;
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  showToast(`User "${usernameToDelete}" deleted.`, 'warn');
  loadUsers();
}

async function openStudentModal() {
  const courses = await apiFetch('/courses');
  const select = document.getElementById('student-course');
  if (!select) return;
  select.innerHTML = '<option value="">Select course...</option>' +
    (courses || []).map(c => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');
  openModal('student-modal');
}

async function openAssignUserCourseModal(id, usernameValue, selectedCourseId) {
  const courses = await apiFetch('/courses');
  const select = document.getElementById('assign-user-course');
  if (!select) return;
  select.innerHTML = '<option value="">Select course...</option>' +
    (courses || []).map(c => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');
  document.getElementById('assign-user-id').value = id;
  document.getElementById('assign-user-email').value = usernameValue;
  select.value = selectedCourseId ?? '';
  openModal('assign-user-course-modal');
}

async function saveUserCourse(e) {
  e.preventDefault();
  const userId = val('assign-user-id');
  const courseIdValue = val('assign-user-course');
  const res = await apiFetch(`/auth/users/${userId}/course`, 'PUT', {
    courseId: courseIdValue || null
  });
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  closeModal('assign-user-course-modal');
  showToast('Student course updated successfully!');
  loadUsers();
}

function openTransferAdminModal() {
  resetForm(['transfer-current-password', 'transfer-new-username', 'transfer-new-password']);
  openModal('transfer-admin-modal');
}

async function saveAdminTransfer(e) {
  e.preventDefault();
  const res = await apiFetch('/auth/transfer-admin', 'POST', {
    currentPassword: val('transfer-current-password'),
    newUsername: val('transfer-new-username'),
    newPassword: val('transfer-new-password')
  });
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }

  closeModal('transfer-admin-modal');
  showToast('Admin access changed. Please sign in again.', 'warn');
  localStorage.clear();
  window.location.href = '/login';
}

async function saveStudentAccess(e) {
  e.preventDefault();
  const res = await apiFetch('/auth/register', 'POST', {
    username: val('student-email'),
    password: val('student-password'),
    role: 'STUDENT',
    courseId: val('student-course')
  });
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  closeModal('student-modal');
  resetForm(['student-email', 'student-password', 'student-course']);
  showToast('Student access created successfully!');
  loadUsers();
}

async function loadDashboard() {
  const stats = await apiFetch('/timetables/stats');
  if (!stats) return;
  document.getElementById('count-teachers').textContent = stats.teachers ?? 0;
  document.getElementById('count-subjects').textContent = stats.subjects ?? 0;
  document.getElementById('count-courses').textContent = stats.courses ?? 0;
  document.getElementById('count-timetables').textContent = stats.timetables ?? 0;
}

async function loadTeachers() {
  const data = await apiFetch('/teachers');
  const tbody = document.getElementById('teachers-tbody');
  if (!tbody || !data) return;
  tbody.innerHTML = data.length ? data.map(t => `
    <tr>
      <td>${t.name}</td>
      <td>${t.email}</td>
      <td>${t.department || '&mdash;'}</td>
      <td><button class="btn-delete" onclick="deleteItem('/teachers/${t.id}', loadTeachers)">Delete</button></td>
    </tr>`).join('') : emptyRow(4);
}

async function saveTeacher(e) {
  e.preventDefault();
  const res = await apiFetch('/teachers', 'POST', {
    name: val('t-name'),
    email: val('t-email'),
    department: val('t-dept'),
    loginPassword: val('t-password')
  });
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  closeModal('teacher-modal');
  resetForm(['t-name', 't-email', 't-dept', 't-password']);
  showToast('Teacher saved and login created successfully!');
  loadTeachers();
}

async function loadSubjects() {
  const data = await apiFetch('/subjects');
  const tbody = document.getElementById('subjects-tbody');
  if (!tbody || !data) return;
  tbody.innerHTML = data.length ? data.map(s => `
    <tr>
      <td>${s.name}</td>
      <td>${s.code}</td>
      <td>${s.weeklyLectures}</td>
      <td><span class="badge ${s.type === 'THEORY' ? 'badge-theory' : 'badge-practical'}">${s.type}</span></td>
      <td>
        <button class="btn-edit" onclick="editSubject(${s.id},'${s.name}','${s.code}',${s.weeklyLectures},'${s.type}')">Edit</button>
        <button class="btn-delete" onclick="deleteItem('/subjects/${s.id}', loadSubjects)">Delete</button>
      </td>
    </tr>`).join('') : emptyRow(5);
}

function editSubject(id, name, code, weeklyLectures, type) {
  document.getElementById('s-id').value = id;
  document.getElementById('s-name').value = name;
  document.getElementById('s-code').value = code;
  document.getElementById('s-lectures').value = weeklyLectures;
  document.getElementById('s-type').value = type;
  document.getElementById('subject-modal-title').textContent = 'Edit Subject';
  openModal('subject-modal');
}

async function saveSubject(e) {
  e.preventDefault();
  const id = document.getElementById('s-id').value;
  const body = {
    name: val('s-name'),
    code: val('s-code'),
    weeklyLectures: parseInt(val('s-lectures'), 10),
    type: val('s-type')
  };
  const res = await apiFetch(id ? `/subjects/${id}` : '/subjects', id ? 'PUT' : 'POST', body);
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  closeModal('subject-modal');
  document.getElementById('s-id').value = '';
  document.getElementById('subject-modal-title').textContent = 'Add Subject';
  resetForm(['s-name', 's-code', 's-lectures']);
  showToast('Subject saved successfully!');
  loadSubjects();
}

async function loadCourses() {
  const data = await apiFetch('/courses');
  const tbody = document.getElementById('courses-tbody');
  if (!tbody || !data) return;
  tbody.innerHTML = data.length ? data.map(c => `
    <tr>
      <td>${c.name}</td>
      <td>${c.code}</td>
      <td><div class="tags">${(c.subjects || []).map(s => `<span class="tag">${s.code}</span>`).join('')}</div></td>
      <td><button class="btn-delete" onclick="deleteItem('/courses/${c.id}', loadCourses)">Delete</button></td>
    </tr>`).join('') : emptyRow(4);
}

async function openCourseModal() {
  const subjects = await apiFetch('/subjects');
  const container = document.getElementById('subject-checkboxes');
  container.innerHTML = subjects.length
    ? subjects.map(s => `<label><input type="checkbox" value="${s.id}"/> ${s.name} (${s.code})</label>`).join('')
    : '<span style="color:#94a3b8;font-size:13px">No subjects added yet</span>';
  openModal('course-modal');
}

async function saveCourse(e) {
  e.preventDefault();
  const checked = [...document.querySelectorAll('#subject-checkboxes input:checked')];
  const res = await apiFetch('/courses', 'POST', {
    name: val('c-name'),
    code: val('c-code'),
    subjects: checked.map(cb => ({ id: parseInt(cb.value, 10) }))
  });
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  closeModal('course-modal');
  resetForm(['c-name', 'c-code']);
  showToast('Course saved successfully!');
  loadCourses();
}

async function loadAssignments() {
  const filterSel = document.getElementById('assign-filter-course');
  if (filterSel && filterSel.options.length <= 1) {
    const courses = await apiFetch('/courses');
    filterSel.innerHTML = '<option value="">All Courses</option>' +
      courses.map(c => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');
  }
  const courseFilter = filterSel?.value || '';
  const path = courseFilter ? `/assignments/course/${courseFilter}` : '/assignments';
  const data = await apiFetch(path);
  const tbody = document.getElementById('assignments-tbody');
  if (!tbody || !data) return;
  tbody.innerHTML = data.length ? data.map(a => `
    <tr>
      <td><strong>${a.teacher?.name || '&mdash;'}</strong><br/><span style="font-size:12px;color:#64748b">${a.teacher?.department || ''}</span></td>
      <td><span class="badge badge-theory">${a.subject?.code || '&mdash;'}</span> ${a.subject?.name || ''}</td>
      <td><span class="tag">${a.course?.code || '&mdash;'}</span> ${a.course?.name || ''}</td>
      <td>
        <button class="btn-edit" onclick="openEditAssignment(${a.id}, ${a.teacher?.id}, ${a.subject?.id}, ${a.course?.id})">Edit</button>
        <button class="btn-delete" onclick="deleteItem('/assignments/${a.id}', loadAssignments)">Delete</button>
      </td>
    </tr>`).join('') : emptyRow(4);
}

async function openEditAssignment(id, teacherId, subjectId, courseIdValue) {
  const [courses, teachers] = await Promise.all([apiFetch('/courses'), apiFetch('/teachers')]);

  const courseSel = document.getElementById('ea-course');
  courseSel.innerHTML = '<option value="">Select course...</option>' +
    courses.map(c => `<option value="${c.id}" data-subjects='${JSON.stringify(c.subjects || [])}'>${c.name} (${c.code})</option>`).join('');
  courseSel.value = courseIdValue;

  const teacherSel = document.getElementById('ea-teacher');
  teacherSel.innerHTML = '<option value="">Select teacher...</option>' +
    teachers.map(t => `<option value="${t.id}">${t.name} - ${t.department || 'N/A'}</option>`).join('');
  teacherSel.value = teacherId;

  const selectedCourse = courses.find(c => c.id === courseIdValue);
  const subjectSel = document.getElementById('ea-subject');
  const subjects = selectedCourse?.subjects || [];
  subjectSel.innerHTML = subjects.length
    ? '<option value="">Select subject...</option>' + subjects.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('')
    : '<option value="">No subjects in this course</option>';
  subjectSel.value = subjectId;

  document.getElementById('ea-id').value = id;
  openModal('assign-edit-modal');
}

function loadSubjectsForEditCourse() {
  const courseSel = document.getElementById('ea-course');
  const selected = courseSel.options[courseSel.selectedIndex];
  const subjectSel = document.getElementById('ea-subject');
  if (!selected || !selected.value) {
    subjectSel.innerHTML = '<option value="">Select course first...</option>';
    return;
  }
  let subjects = [];
  try { subjects = JSON.parse(selected.dataset.subjects || '[]'); } catch { subjects = []; }
  subjectSel.innerHTML = subjects.length
    ? '<option value="">Select subject...</option>' + subjects.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('')
    : '<option value="">No subjects in this course</option>';
}

async function updateAssignment(e) {
  e.preventDefault();
  const id = val('ea-id');
  const teacherIdValue = parseInt(val('ea-teacher'), 10);
  const subjectIdValue = parseInt(val('ea-subject'), 10);
  const courseIdValue = parseInt(val('ea-course'), 10);
  if (!teacherIdValue || !subjectIdValue || !courseIdValue) {
    showToast('Please select all fields.', 'error');
    return;
  }
  const res = await apiFetch(`/assignments/${id}`, 'PUT', { teacherId: teacherIdValue, subjectId: subjectIdValue, courseId: courseIdValue });
  if (res && res.error) {
    showToast(res.error, 'error');
    return;
  }
  closeModal('assign-edit-modal');
  showToast('Assignment updated successfully!');
  loadAssignments();
}

async function openAssignModal() {
  const [courses, teachers] = await Promise.all([apiFetch('/courses'), apiFetch('/teachers')]);

  const filterSel = document.getElementById('assign-filter-course');
  filterSel.innerHTML = '<option value="">All Courses</option>' +
    courses.map(c => `<option value="${c.id}">${c.name} (${c.code})</option>`).join('');

  const courseSel = document.getElementById('a-course');
  courseSel.innerHTML = '<option value="">Select course...</option>' +
    courses.map(c => `<option value="${c.id}" data-subjects='${JSON.stringify(c.subjects || [])}'>${c.name} (${c.code})</option>`).join('');

  const teacherSel = document.getElementById('a-teacher');
  teacherSel.innerHTML = '<option value="">Select teacher...</option>' +
    teachers.map(t => `<option value="${t.id}">${t.name} - ${t.department || 'N/A'}</option>`).join('');

  document.getElementById('a-subject').innerHTML = '<option value="">Select course first...</option>';
  openModal('assign-modal');
}

function loadSubjectsForCourse() {
  const courseSel = document.getElementById('a-course');
  const selected = courseSel.options[courseSel.selectedIndex];
  const subjectSel = document.getElementById('a-subject');
  if (!selected || !selected.value) {
    subjectSel.innerHTML = '<option value="">Select course first...</option>';
    return;
  }
  let subjects = [];
  try { subjects = JSON.parse(selected.dataset.subjects || '[]'); } catch { subjects = []; }
  subjectSel.innerHTML = subjects.length
    ? '<option value="">Select subject...</option>' + subjects.map(s => `<option value="${s.id}">${s.name} (${s.code})</option>`).join('')
    : '<option value="">No subjects in this course</option>';
}

async function saveAssignment(e) {
  e.preventDefault();
  const teacherIdValue = parseInt(val('a-teacher'), 10);
  const subjectIdValue = parseInt(val('a-subject'), 10);
  const courseIdValue = parseInt(val('a-course'), 10);
  if (!teacherIdValue || !subjectIdValue || !courseIdValue) {
    showToast('Please select course, subject and teacher.', 'error');
    return;
  }
  const res = await apiFetch('/assignments', 'POST', { teacherId: teacherIdValue, subjectId: subjectIdValue, courseId: courseIdValue });
  if (res && res.id) {
    closeModal('assign-modal');
    showToast('Teacher assigned successfully!');
    loadAssignments();
  } else if (res && res.error) {
    showToast(res.error, 'error');
  }
}

async function loadSlots() {
  const data = await apiFetch('/timeslots');
  const tbody = document.getElementById('slots-tbody');
  if (!tbody || !data) return;
  tbody.innerHTML = data.length ? data.map(s => `
    <tr>
      <td>${s.day}</td>
      <td>${s.type === 'BREAK' ? '&mdash;' : s.period}</td>
      <td>${s.startTime}</td>
      <td>${s.endTime}</td>
      <td><span class="badge ${s.type === 'BREAK' ? 'badge-break' : 'badge-lecture'}">${s.type}</span></td>
      <td>
        <button class="btn-edit" onclick="openEditSlot(${s.id},'${s.day}',${s.period},'${s.startTime}','${s.endTime}','${s.type}')">Edit</button>
        <button class="btn-delete" onclick="deleteItem('/timeslots/${s.id}', loadSlots)">Delete</button>
      </td>
    </tr>`).join('') : emptyRow(6);
}

async function saveSlot(e) {
  e.preventDefault();
  await apiFetch('/timeslots', 'POST', {
    day: val('sl-day'),
    period: parseInt(val('sl-period'), 10) || 0,
    startTime: val('sl-start'),
    endTime: val('sl-end'),
    type: val('sl-type')
  });
  closeModal('slot-modal');
  showToast('Time slot saved successfully!');
  loadSlots();
}

async function autoGenerateSlots() {
  const result = await apiFetch('/timeslots/auto-generate', 'POST');
  if (result) {
    showToast('Time slots generated successfully!');
    loadSlots();
  }
}

async function copyToRemainingDays() {
  const data = await apiFetch('/timeslots');
  if (!data || !data.length) {
    showToast('No time slots found to copy.', 'error');
    return;
  }

  const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const daysWithSlots = [...new Set(data.map(s => s.day))];
  const missingDays = allDays.filter(d => !daysWithSlots.includes(d));
  if (!missingDays.length) {
    showToast('All days already have time slots!', 'warn');
    return;
  }

  const sourceDay = daysWithSlots[0];
  const sourceSlots = data.filter(s => s.day === sourceDay);
  for (const day of missingDays) {
    for (const slot of sourceSlots) {
      await apiFetch('/timeslots', 'POST', {
        day,
        period: slot.period,
        startTime: slot.startTime,
        endTime: slot.endTime,
        type: slot.type
      });
    }
  }

  showToast(`Copied ${sourceDay} slots to: ${missingDays.join(', ')}`);
  loadSlots();
}

function openEditSlot(id, day, period, start, end, type) {
  document.getElementById('edit-sl-id').value = id;
  document.getElementById('edit-sl-day').value = day;
  document.getElementById('edit-sl-period').value = period;
  document.getElementById('edit-sl-start').value = start;
  document.getElementById('edit-sl-end').value = end;
  document.getElementById('edit-sl-type').value = type;
  openModal('slot-edit-modal');
}

async function updateSlot(e) {
  e.preventDefault();
  const id = val('edit-sl-id');
  await apiFetch(`/timeslots/${id}`, 'PUT', {
    day: val('edit-sl-day'),
    period: parseInt(val('edit-sl-period'), 10) || 0,
    startTime: val('edit-sl-start'),
    endTime: val('edit-sl-end'),
    type: val('edit-sl-type')
  });
  closeModal('slot-edit-modal');
  showToast('Time slot updated!');
  loadSlots();
}

async function loadGenerate() {
  const courses = await apiFetch('/courses');
  const container = document.getElementById('generate-course-cards');
  const msg = document.getElementById('generate-msg');
  msg.textContent = '';

  if (!courses || !courses.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">Class</div>
        <p>No courses found</p>
        <span>Add courses first before generating a timetable</span>
      </div>`;
    return;
  }

  container.innerHTML = courses.map(c => `
    <div class="card generate-course-card" onclick="generateForCourse(${c.id}, '${c.name.replace(/'/g, "\\'")}', this)" style="cursor:pointer;flex-direction:column;align-items:flex-start;gap:12px">
      <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
        <div class="card-icon" style="background:#ede9fe;width:44px;height:44px;font-size:22px">C</div>
        <span class="badge badge-theory">${c.code}</span>
      </div>
      <div>
        <p style="font-weight:700;font-size:15px;color:#0f172a">${c.name}</p>
        <p style="font-size:12px;color:#64748b;margin-top:4px">${(c.subjects || []).length} subject(s)</p>
      </div>
      <button class="btn-primary btn-full" style="margin-top:0" onclick="event.stopPropagation();generateForCourse(${c.id}, '${c.name.replace(/'/g, "\\'")}', this.closest('.card'))">Generate</button>
    </div>`).join('');
}

async function generateForCourse(courseIdValue, courseLabel, cardEl) {
  const msg = document.getElementById('generate-msg');
  msg.style.color = '#16a34a';
  msg.textContent = `Generating timetable for ${courseLabel}...`;
  cardEl.style.opacity = '0.6';
  cardEl.style.pointerEvents = 'none';

  const result = await apiFetch(`/timetables/generate/${courseIdValue}`, 'POST');

  cardEl.style.opacity = '1';
  cardEl.style.pointerEvents = '';

  if (result && result.length >= 0) {
    msg.textContent = `Generated ${result.length} entries for ${courseLabel}.`;
    showToast(`Timetable for ${courseLabel} generated!`);
  } else {
    msg.style.color = '#dc2626';
    msg.textContent = `Failed to generate for ${courseLabel}. Make sure time slots and assignments exist.`;
  }
}

async function generateTimetable() {
  const msg = document.getElementById('generate-msg');
  msg.style.color = '#16a34a';
  msg.textContent = 'Generating for all courses...';
  const result = await apiFetch('/timetables/generate', 'POST');
  if (result && result.length >= 0) {
    msg.textContent = `Generated ${result.length} total entries for all courses.`;
    showToast('All timetables generated!');
    loadGenerate();
  } else {
    msg.style.color = '#dc2626';
    msg.textContent = 'Generation failed. Make sure courses, subjects, teachers and time slots exist.';
  }
}

async function loadTimetables() {
  const data = await apiFetch('/timetables');
  const container = document.getElementById('timetables-content');
  const title = document.getElementById('timetable-heading');
  const subtitle = document.getElementById('timetable-subtitle');

  if (title) {
    title.textContent = role === 'ADMIN' ? 'View Timetables' : role === 'TEACHER' ? 'My Teaching Timetable' : 'My Timetable';
  }
  if (subtitle) {
    subtitle.textContent = role === 'TEACHER'
      ? `Signed in as ${username}`
      : role === 'STUDENT' && courseName
        ? `Showing timetable for ${courseName}`
        : '';
  }

  if (!data || !data.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">No timetable</div>
        <p>No timetable available</p>
        <span>${role === 'ADMIN' ? 'Go to Generate page to create a timetable' : 'Ask admin to generate or assign your timetable access'}</span>
      </div>`;
    return;
  }

  let allSlots = await apiFetch('/timeslots');
  if (!Array.isArray(allSlots) || !allSlots.length) {
    allSlots = data
      .map(t => t.timeSlot)
      .filter(Boolean);
  }

  const byCourse = {};
  data.forEach(t => {
    const key = t.course?.name || 'Unknown';
    if (!byCourse[key]) byCourse[key] = [];
    byCourse[key].push(t);
  });

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const allPeriodKeys = [...new Set(allSlots.map(s => `${s.startTime}-${s.endTime}`))].sort();

  container.innerHTML = Object.entries(byCourse).map(([courseLabel, entries]) => {
    const bySlot = {};
    entries.forEach(e => {
      const key = `${e.timeSlot?.startTime}-${e.timeSlot?.endTime}`;
      if (!bySlot[key]) bySlot[key] = {};
      bySlot[key][e.timeSlot?.day] = e;
    });

    const rows = allPeriodKeys.map(time => {
      const dayMap = bySlot[time] || {};
      const isBreak = allSlots.some(s => `${s.startTime}-${s.endTime}` === time && s.type === 'BREAK');
      return `
      <tr>
        <td><strong>${time}</strong>${isBreak ? ' <span class="badge badge-break" style="font-size:10px">BREAK</span>' : ''}</td>
        ${days.map(day => {
          const entry = dayMap[day];
          if (isBreak) return '<td style="background:#fff5f5;color:#dc2626;text-align:center;font-size:12px">&mdash;</td>';
          return entry
            ? `<td><div class="slot-cell">${entry.subject?.code || ''}</div><div class="slot-subject">${entry.subject?.name || ''}</div><div class="slot-teacher">${entry.teacher?.name || ''}</div></td>`
            : '<td>&mdash;</td>';
        }).join('')}
      </tr>`;
    }).join('');

    return `
      <div class="timetable-container">
        <h3>${courseLabel}</h3>
        <table class="timetable-grid">
          <thead>
            <tr>
              <th>Time</th>
              ${days.map(day => `<th>${day}</th>`).join('')}
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }).join('');
}

async function apiFetch(path, method = 'GET', body = null) {
  try {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.toLowerCase().startsWith('http')) {
      console.error('Blocked invalid path:', path);
      return [];
    }

    const opts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      }
    };
    if (body) opts.body = JSON.stringify(body);

    const url = new URL(API + path, window.location.origin).toString();
    const res = await fetch(url, opts);

    if (res.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
      return null;
    }
    if (res.status === 403) {
      showToast('Access denied. You do not have permission for this action.', 'error');
      return null;
    }
    if (!res.ok) {
      const text = await res.text();
      try { return text ? JSON.parse(text) : {}; } catch { return {}; }
    }

    const text = await res.text();
    return text ? JSON.parse(text) : true;
  } catch (err) {
    console.error('API error:', err);
    return [];
  }
}

function val(id) {
  return document.getElementById(id)?.value || '';
}

function resetForm(ids) {
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function emptyRow(cols) {
  return `<tr><td colspan="${cols}" style="text-align:center;color:#94a3b8;padding:32px">No data found</td></tr>`;
}

function deleteItem(path, reload) {
  apiFetch(path, 'DELETE').then(res => {
    if (res === null) return;
    if (res && res.error) {
      showToast(res.error, 'error');
      return;
    }
    showToast('Deleted successfully!', 'warn');
    reload();
  });
}

function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

function closeModalOutside(e, id) {
  if (e.target.id === id) closeModal(id);
}
