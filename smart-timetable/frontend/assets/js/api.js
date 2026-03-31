const API = 'http://localhost:8080/api';

async function apiFetch(path, method = 'GET', body = null) {
  try {
    const opts = { 
      method, 
      headers: { 'Content-Type': 'application/json' }
    };
    const token = localStorage.getItem('token');
    if (token) {
      opts.headers['Authorization'] = `Bearer ${token}`;
    }
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API + path, opts);
    if (!res.ok) {
      if (res.status === 401) {
        localStorage.clear();
        window.location.href = '/login.html';
        return [];
      }
      throw new Error(res.statusText);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : [];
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
  if (!confirm('Delete this item?')) return;
  apiFetch(path, 'DELETE').then(reload);
}

function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function closeModalOutside(e, id) { if (e.target.id === id) closeModal(id); }
