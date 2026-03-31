async function loadDashboard() {
  try {
    const stats = await fetch(`${API}/timetables/stats`).then(r => r.json());
    document.getElementById('count-teachers').textContent   = stats.teachers   ?? 0;
    document.getElementById('count-subjects').textContent   = stats.subjects   ?? 0;
    document.getElementById('count-courses').textContent    = stats.courses    ?? 0;
    document.getElementById('count-timetables').textContent = stats.timetables ?? 0;
  } catch { /* backend not running */ }
}
