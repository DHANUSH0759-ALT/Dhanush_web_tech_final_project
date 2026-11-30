export const CATS = ['Electronics', 'Books', 'ID & Cards', 'Keys', 'Clothing', 'Bags', 'Other'];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Fetch wrapper: JSON in, JSON out, throws Error(message) on non-2xx
export async function api(path, { method = 'GET', body } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (body instanceof FormData) opts.body = body;
  else if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const res = await fetch('/api' + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || 'Request failed'), { status: res.status });
  return data;
}

export function toast(msg, isErr = false) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.style.color = isErr ? 'var(--bad)' : 'var(--text)'; t.style.display = 'block';
  setTimeout(() => (t.style.display = 'none'), 3000);
}

// Renders the nav bar and returns the logged-in user (or null)
export async function renderNav() {
  const user = await api('/auth/me').then(r => r.user).catch(() => null);
  document.getElementById('nav').innerHTML =
    '<a href="/">Browse</a><a href="/report.html">Report an item</a>' +
    (user ? '<a href="/dashboard.html">My dashboard</a>' + (user.role === 'admin' ? '<a href="/admin.html">Admin</a>' : '') +
      '<button id="logout">Log out</button>' : '<a href="/login.html">Log in</a>');
  document.getElementById('logout')?.addEventListener('click', async () => { await api('/auth/logout', { method: 'POST' }); location.href = '/'; });
  return user;
}

export const itemCard = i => `
  <a class="card" href="/item.html?id=${i._id}">
    <div class="ph" ${i.image ? `style="background-image:url('${esc(i.image)}')"` : ''}>${i.image ? '' : esc(i.category)}</div>
    <div class="body">
      <span class="badge ${i.type}">${i.type}</span><span class="badge ${i.status}">${i.status}</span>
      <h3>${esc(i.title)}</h3>
      <div class="meta">${esc(i.location)} · ${fmt(i.date)}</div>
    </div></a>`;

// Shared click/change handling for dashboard and admin buttons
export function wireActions(reload) {
  const run = async fn => { try { await fn(); await reload(); } catch (e) { toast(e.message, true); } };
  document.body.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const { act, id } = b.dataset;
    run(async () => {
      if (act === 'del') { if (!confirm('Delete this listing and its claims?')) return; await api('/items/' + id, { method: 'DELETE' }); }
      else if (act === 'returned') await api('/items/' + id, { method: 'PUT', body: { status: 'returned' } });
      else await api('/claims/' + id + '/status', { method: 'PATCH', body: { status: act } });
    });
  });
  document.body.addEventListener('change', e => {
    const s = e.target.closest('[data-set-status]'); if (!s) return;
    run(() => api('/items/' + s.dataset.setStatus, { method: 'PUT', body: { status: s.value } }));
  });
}
