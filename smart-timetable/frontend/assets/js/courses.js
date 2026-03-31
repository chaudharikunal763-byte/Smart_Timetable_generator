async function loadCourses() {
  const data = await apiFetch('/courses');
  const tbody = document.getElementById('courses-tbody');
  tbody.innerHTML = data.length
    ? data.map(c => `
        <tr>
          <td>${c.name}</td>
          <td>${c.code}</td>
          <td><div class="tags">${(c.subjects || []).map(s => `<span class="tag">${s.code}</span>`).join('')}</div></td>
          <td><button class="btn-delete" onclick="deleteItem('/courses/${c.id}', loadCourses)">🗑️</button></td>
        </tr>`).join('')
    : emptyRow(4);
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
  resetForm(['c-name', 'c-code']);
  loadCourses();
}
