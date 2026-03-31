let selectedRole = 'ADMIN';

function selectRole(role, el) {
  selectedRole = role;
  document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  const icons  = { ADMIN: '🛡️', TEACHER: '👨🏫', STUDENT: '🎓' };
  const labels = { ADMIN: 'Admin', TEACHER: 'Teacher', STUDENT: 'Student' };
  document.getElementById('selected-role-badge').textContent = icons[role] + ' ' + labels[role];
}

async function handleLogin(e) {
  e.preventDefault();
  const btn      = document.getElementById('login-btn');
  const errEl    = document.getElementById('error-msg');
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  btn.textContent = 'Signing in...';
  btn.disabled = true;
  errEl.style.display = 'none';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok) {
      errEl.textContent = data.error || 'Login failed';
      errEl.style.display = 'block';
      return;
    }

    if (data.role !== selectedRole) {
      selectedRole = data.role;
      const icons  = { ADMIN: '🛡️', TEACHER: '👨🏫', STUDENT: '🎓' };
      const labels = { ADMIN: 'Admin', TEACHER: 'Teacher', STUDENT: 'Student' };
      document.getElementById('selected-role-badge').textContent = icons[data.role] + ' ' + labels[data.role];
    }

    localStorage.setItem('token', data.token);
    localStorage.setItem('role', data.role);
    localStorage.setItem('username', data.username);
    window.location.href = '/index.html';

  } catch {
    errEl.textContent = 'Cannot connect to server. Make sure backend is running.';
    errEl.style.display = 'block';
  } finally {
    btn.textContent = 'Sign In';
    btn.disabled = false;
  }
}

if (localStorage.getItem('token')) window.location.href = '/index.html';
