async function loadTeachers() {
  const data = await apiFetch('/teachers');
  const tbody = document.getElementById('teachers-tbody');
  tbody.innerHTML = data.length
    ? data.map(t => `
        <tr>
          <td>${t.name}</td>
          <td>${t.email}</td>
          <td>${t.department || '—'}</td>
          <td><button class="btn-delete" onclick="deleteItem('/teachers/${t.id}', loadTeachers)">🗑️</button></td>
        </tr>`).join('')
    : emptyRow(4);
}

async function saveTeacher(e) {
  e.preventDefault();
  await apiFetch('/teachers', 'POST', {
    name: val('t-name'), email: val('t-email'), department: val('t-dept')
  });
  closeModal('teacher-modal');
  resetForm(['t-name', 't-email', 't-dept']);
  loadTeachers();
}
