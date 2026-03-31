async function generateTimetable() {
  const msg = document.getElementById('generate-msg');
  msg.textContent = 'Generating...';
  msg.style.color = '';
  try {
    const result = await apiFetch('/timetables/generate', 'POST');
    msg.textContent = `✅ Generated ${result.length} timetable entries successfully!`;
  } catch {
    msg.textContent = '❌ Generation failed. Make sure courses, subjects, teachers and time slots exist.';
    msg.style.color = '#dc2626';
  }
}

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

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const byCourse = data.reduce((acc, t) => {
    const key = t.course?.name || 'Unknown';
    (acc[key] = acc[key] || []).push(t);
    return acc;
  }, {});

  container.innerHTML = Object.entries(byCourse).map(([course, entries]) => {
    const bySlot = entries.reduce((acc, e) => {
      const key = `${e.timeSlot?.startTime}–${e.timeSlot?.endTime}`;
      (acc[key] = acc[key] || {})[e.timeSlot?.day] = e;
      return acc;
    }, {});

    const rows = Object.entries(bySlot).map(([time, dayMap]) => `
      <tr>
        <td><strong>${time}</strong></td>
        ${days.map(d => {
          const e = dayMap[d];
          return e
            ? `<td>
                <div class="slot-cell">${e.subject?.code || ''}</div>
                <div class="slot-subject">${e.subject?.name || ''}</div>
                <div class="slot-teacher">${e.teacher?.name || ''}</div>
               </td>`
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
