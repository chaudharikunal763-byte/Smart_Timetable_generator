function loadPage(page) {
  const handlers = {
    dashboard:  loadDashboard,
    teachers:   loadTeachers,
    subjects:   loadSubjects,
    courses:    loadCourses,
    timeslots:  loadSlots,
    timetables: loadTimetables,
  };
  handlers[page]?.();
}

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
