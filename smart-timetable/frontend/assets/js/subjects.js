async function loadSubjects() {
  const data = await apiFetch('/subjects');
  const tbody = document.getElementById('subjects-tbody');
  tbody.innerHTML = data.length
    ? data.map(s => `
        <tr>
          <td>${s.name}</td>
          <td>${s.code}</td>
          <td>${s.weeklyLectures}</td>
          <td><span class="badge ${s.type === 'THEORY' ? 'badge-theory' : 'badge-practical'}">${s.type}</span></td>
          <td>
            <button class="btn-edit" onclick="editSubject(${s.id}, '${s.name}', '${s.code}', ${s.weeklyLectures}, '${s.type}')">✏️</button>
            <button class="btn-delete" onclick="deleteItem('/subjects/${s.id}', loadSubjects)">🗑️</button>
          </td>
        </tr>`).join('')
    : emptyRow(5);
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
    name: val('s-name'), code: val('s-code'),
    weeklyLectures: parseInt(val('s-lectures')), type: val('s-type')
  };
  await apiFetch(id ? `/subjects/${id}` : '/subjects', id ? 'PUT' : 'POST', body);
  closeModal('subject-modal');
  document.getElementById('s-id').value = '';
  document.getElementById('subject-modal-title').textContent = 'Add Subject';
  resetForm(['s-name', 's-code', 's-lectures']);
  loadSubjects();
}
