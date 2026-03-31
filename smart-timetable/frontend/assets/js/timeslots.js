async function loadSlots() {
  const data = await apiFetch('/timeslots');
  const tbody = document.getElementById('slots-tbody');
  tbody.innerHTML = data.length
    ? data.map(s => `
        <tr>
          <td>${s.day}</td>
          <td>${s.type === 'BREAK' ? '—' : s.period}</td>
          <td>${s.startTime}</td>
          <td>${s.endTime}</td>
          <td><span class="badge ${s.type === 'BREAK' ? 'badge-break' : 'badge-lecture'}">${s.type}</span></td>
          <td><button class="btn-delete" onclick="deleteItem('/timeslots/${s.id}', loadSlots)">🗑️</button></td>
        </tr>`).join('')
    : emptyRow(6);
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
