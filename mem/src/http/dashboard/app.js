const API = window.location.origin + '/api';
let currentPage = 1;
const pageSize = 20;

// Tab navigation
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');

    if (btn.dataset.tab === 'stats') loadStats();
    if (btn.dataset.tab === 'logs') loadLogs();
    if (btn.dataset.tab === 'graph') loadGraph();
    if (btn.dataset.tab === 'settings') loadBackups();
  });
});

// MCP config display
document.getElementById('mcpConfig').textContent = JSON.stringify({
  mcpServers: {
    openmemory: {
      command: "openmemory",
      args: []
    }
  }
}, null, 2);

// ---- Safe DOM Helpers ----

function createEl(tag, attrs, children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'className') el.className = v;
      else if (k === 'onclick') el.addEventListener('click', v);
      else if (k === 'disabled') el.disabled = v;
      else el.setAttribute(k, v);
    }
  }
  if (children) {
    if (typeof children === 'string') el.textContent = children;
    else if (Array.isArray(children)) children.forEach(c => { if (c) el.appendChild(c); });
    else el.appendChild(children);
  }
  return el;
}

function clearEl(el) { while (el.firstChild) el.removeChild(el.firstChild); }

// ---- MEMORIES ----

async function loadMemories() {
  const source = document.getElementById('filterSource').value;
  const category = document.getElementById('filterCategory').value;
  const namespace = document.getElementById('filterNamespace').value;

  const params = new URLSearchParams({ page: currentPage, limit: pageSize });
  if (source) params.set('source', source);
  if (category) params.set('category', category);
  if (namespace) params.set('namespace', namespace);

  const res = await fetch(API + '/memories?' + params);
  const data = await res.json();

  renderMemories(data.data, document.getElementById('memoriesList'));
  renderPagination(data.total, data.page, data.limit);
  document.getElementById('memoryCount').textContent = data.total + ' memories';
}

function renderMemories(memories, container) {
  clearEl(container);

  if (!memories.length) {
    const empty = createEl('div', { className: 'memory-card' }, 'No memories found.');
    empty.style.textAlign = 'center';
    empty.style.color = 'var(--text-muted)';
    empty.style.padding = '40px';
    container.appendChild(empty);
    return;
  }

  for (const m of memories) {
    const card = createEl('div', { className: 'memory-card', onclick: () => openEdit(m.id) });

    const content = createEl('div', { className: 'memory-content' });
    if (m.is_pinned) {
      content.appendChild(createEl('span', { className: 'pin-badge' }, '\u{1F4CC}'));
    }
    content.appendChild(document.createTextNode(m.content));
    card.appendChild(content);

    const meta = createEl('div', { className: 'memory-meta' });
    meta.appendChild(createEl('span', { className: 'tag tag-source' }, m.source));
    meta.appendChild(createEl('span', { className: 'tag tag-category' }, m.category || 'general'));

    if (m.namespace && m.namespace !== 'default') {
      meta.appendChild(createEl('span', { className: 'tag' }, m.namespace));
    }

    if (m.tags) {
      m.tags.split(',').forEach(t => {
        if (t.trim()) meta.appendChild(createEl('span', { className: 'tag' }, t.trim()));
      });
    }

    if (m.similarity_score) {
      meta.appendChild(createEl('span', { className: 'similarity-score' }, (m.similarity_score * 100).toFixed(1) + '% match'));
    }

    // Importance bar
    if (typeof m.importance === 'number') {
      const impWrap = createEl('span', {});
      const impBar = createEl('span', { className: 'importance-bar' });
      const impLevel = m.importance >= 0.7 ? 'high' : m.importance >= 0.4 ? 'medium' : 'low';
      const impFill = createEl('span', { className: 'importance-bar-fill ' + impLevel });
      impFill.style.width = (m.importance * 100) + '%';
      impBar.appendChild(impFill);
      impWrap.appendChild(impBar);
      meta.appendChild(impWrap);
    }

    if (m.access_count > 0) {
      meta.appendChild(createEl('span', { className: 'access-count' }, m.access_count + ' views'));
    }

    meta.appendChild(createEl('span', {}, 'v' + (m.version || 1)));
    meta.appendChild(createEl('span', {}, timeAgo(m.created_at)));

    card.appendChild(meta);
    container.appendChild(card);
  }
}

function renderPagination(total, page, limit) {
  const pages = Math.ceil(total / limit);
  const container = document.getElementById('pagination');
  clearEl(container);
  if (pages <= 1) return;

  container.appendChild(createEl('button', { disabled: page <= 1, onclick: () => goPage(page - 1) }, 'Prev'));

  for (let i = 1; i <= Math.min(pages, 7); i++) {
    container.appendChild(createEl('button', {
      className: i === page ? 'active' : '',
      onclick: () => goPage(i)
    }, String(i)));
  }

  container.appendChild(createEl('button', { disabled: page >= pages, onclick: () => goPage(page + 1) }, 'Next'));
}

function goPage(p) { currentPage = p; loadMemories(); }

// ---- SEARCH ----

document.getElementById('btnSearch').addEventListener('click', doSearch);
document.getElementById('searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });

async function doSearch() {
  const query = document.getElementById('searchInput').value.trim();
  if (!query) return;

  const type = document.getElementById('searchType').value;
  const endpoint = type === 'semantic' ? '/search/semantic' : '/search';
  const res = await fetch(API + endpoint + '?q=' + encodeURIComponent(query));
  const data = await res.json();

  renderMemories(Array.isArray(data) ? data : data.data || [], document.getElementById('searchResults'));
}

// ---- STATS ----

async function loadStats() {
  const res = await fetch(API + '/stats');
  const s = await res.json();

  document.getElementById('dbSize').textContent = s.db_size_mb + ' MB';

  const grid = document.getElementById('statsGrid');
  clearEl(grid);

  // Simple stat cards
  const simpleStats = [
    { title: 'Total Active', value: s.active_memories },
    { title: 'Deleted', value: s.deleted_memories },
    { title: 'Hidden', value: s.hidden_memories },
    { title: 'Expiring Soon (24h)', value: s.expiring_soon },
  ];

  for (const stat of simpleStats) {
    const card = createEl('div', { className: 'stat-card' });
    card.appendChild(createEl('h3', {}, stat.title));
    card.appendChild(createEl('div', { className: 'stat-value' }, String(stat.value)));
    grid.appendChild(card);
  }

  // Breakdown cards
  const breakdowns = [
    { title: 'By Source', data: s.by_source },
    { title: 'By Category', data: s.by_category },
    { title: 'By Namespace', data: s.by_namespace },
  ];

  for (const bd of breakdowns) {
    const card = createEl('div', { className: 'stat-card' });
    card.appendChild(createEl('h3', {}, bd.title));
    const breakdown = createEl('div', { className: 'stat-breakdown' });
    const entries = Object.entries(bd.data);
    if (entries.length === 0) {
      breakdown.appendChild(createEl('div', {}, 'No data'));
    } else {
      for (const [k, v] of entries) {
        const row = createEl('div', {});
        row.appendChild(createEl('span', {}, k));
        row.appendChild(createEl('span', {}, String(v)));
        breakdown.appendChild(row);
      }
    }
    card.appendChild(breakdown);
    grid.appendChild(card);
  }

  // Database card
  const dbCard = createEl('div', { className: 'stat-card' });
  dbCard.appendChild(createEl('h3', {}, 'Database'));
  const dbBreakdown = createEl('div', { className: 'stat-breakdown' });
  const dbRows = [
    ['Size', s.db_size_mb + ' MB'],
    ['Oldest', s.oldest_memory ? s.oldest_memory.split('T')[0] : 'N/A'],
    ['Newest', s.newest_memory ? s.newest_memory.split('T')[0] : 'N/A'],
  ];
  for (const [k, v] of dbRows) {
    const row = createEl('div', {});
    row.appendChild(createEl('span', {}, k));
    row.appendChild(createEl('span', {}, v));
    dbBreakdown.appendChild(row);
  }
  dbCard.appendChild(dbBreakdown);
  grid.appendChild(dbCard);
}

// ---- LOGS ----

async function loadLogs() {
  const action = document.getElementById('logActionFilter').value;
  const params = new URLSearchParams({ limit: '50' });
  if (action) params.set('action', action);

  const res = await fetch(API + '/logs?' + params);
  const data = await res.json();

  const container = document.getElementById('logsList');
  clearEl(container);

  if (!data.data.length) {
    const empty = createEl('div', {}, 'No logs yet.');
    empty.style.textAlign = 'center';
    empty.style.color = 'var(--text-muted)';
    empty.style.padding = '40px';
    container.appendChild(empty);
    return;
  }

  for (const l of data.data) {
    const entry = createEl('div', { className: 'log-entry' });
    entry.appendChild(createEl('span', { className: 'log-time' }, new Date(l.created_at).toLocaleString()));
    entry.appendChild(createEl('span', { className: 'log-action ' + l.action }, l.action));

    let detail = '';
    if (l.memory_id) detail += 'Memory: ' + l.memory_id.slice(0, 8) + '... ';
    if (l.query) detail += 'Query: "' + l.query + '" ';
    if (l.agent_name) detail += 'Agent: ' + l.agent_name;
    entry.appendChild(createEl('span', { className: 'log-detail' }, detail));

    container.appendChild(entry);
  }
}

// ---- EDIT MODAL ----

async function openEdit(id) {
  const res = await fetch(API + '/memories/' + id);
  if (!res.ok) return;
  const m = await res.json();

  document.getElementById('editId').value = m.id;
  document.getElementById('editContent').value = m.content;
  document.getElementById('editTags').value = m.tags || '';
  document.getElementById('editCategory').value = m.category || 'general';
  document.getElementById('editNamespace').value = m.namespace || 'default';
  document.getElementById('editModal').style.display = 'flex';
}

document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('editModal').addEventListener('click', e => { if (e.target.id === 'editModal') closeModal(); });

function closeModal() { document.getElementById('editModal').style.display = 'none'; }

document.getElementById('btnSaveEdit').addEventListener('click', async () => {
  const id = document.getElementById('editId').value;
  await fetch(API + '/memories/' + id, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: document.getElementById('editContent').value,
      tags: document.getElementById('editTags').value,
      category: document.getElementById('editCategory').value,
      namespace: document.getElementById('editNamespace').value,
    })
  });
  closeModal();
  loadMemories();
});

document.getElementById('btnDeleteMemory').addEventListener('click', async () => {
  const id = document.getElementById('editId').value;
  if (!confirm('Delete this memory?')) return;
  await fetch(API + '/memories/' + id, { method: 'DELETE' });
  closeModal();
  loadMemories();
});

// ---- EXPORT ----

document.getElementById('btnExportJson').addEventListener('click', () => {
  window.open(API + '/export?format=json', '_blank');
});

document.getElementById('btnExportCsv').addEventListener('click', () => {
  window.open(API + '/export?format=csv', '_blank');
});

// ---- FILTERS ----

document.getElementById('filterSource').addEventListener('change', () => { currentPage = 1; loadMemories(); });
document.getElementById('filterCategory').addEventListener('change', () => { currentPage = 1; loadMemories(); });
document.getElementById('filterNamespace').addEventListener('change', () => { currentPage = 1; loadMemories(); });
document.getElementById('btnRefresh').addEventListener('click', loadMemories);
document.getElementById('btnRefreshLogs').addEventListener('click', loadLogs);
document.getElementById('logActionFilter').addEventListener('change', loadLogs);

// Populate source and namespace filters from stats
async function loadFilters() {
  try {
    const res = await fetch(API + '/stats');
    const stats = await res.json();

    const srcSelect = document.getElementById('filterSource');
    for (const src of Object.keys(stats.by_source)) {
      const opt = document.createElement('option');
      opt.value = src;
      opt.textContent = src;
      srcSelect.appendChild(opt);
    }

    const nsSelect = document.getElementById('filterNamespace');
    for (const ns of Object.keys(stats.by_namespace)) {
      const opt = document.createElement('option');
      opt.value = ns;
      opt.textContent = ns;
      nsSelect.appendChild(opt);
    }
  } catch (e) { /* ignore on first load */ }
}

// ---- UTILS ----

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  const days = Math.floor(hrs / 24);
  if (days < 30) return days + 'd ago';
  return new Date(dateStr).toLocaleDateString();
}

// ==========================================
// Enterprise Features
// ==========================================

let enterpriseMode = false;

async function checkEnterprise() {
  try {
    const res = await fetch(API + '/keys');
    if (res.status !== 404) {
      enterpriseMode = true;
      document.querySelectorAll('.enterprise-only').forEach(el => {
        el.style.display = '';
      });
    }
  } catch (e) { /* not enterprise */ }
}

// ---- Account Tab ----

async function loadApiKeys() {
  if (!enterpriseMode) return;
  try {
    const res = await fetch(API + '/keys');
    if (!res.ok) return;
    const keys = await res.json();

    const container = document.getElementById('apiKeysList');
    clearEl(container);

    if (!keys.length) {
      container.appendChild(createEl('div', { style: 'padding:20px;text-align:center;color:var(--text-muted)' }, 'No API keys.'));
      return;
    }

    for (const k of keys) {
      const row = createEl('div', { className: 'key-row' });
      row.appendChild(createEl('span', { className: 'key-prefix' }, k.key_prefix + '...'));
      row.appendChild(createEl('span', { className: 'key-name' }, k.name || '(unnamed)'));
      row.appendChild(createEl('span', { className: 'key-used' }, k.last_used_at ? 'Used: ' + timeAgo(k.last_used_at) : 'Never used'));
      row.appendChild(createEl('button', { className: 'btn-sm-danger', onclick: () => revokeKey(k.id) }, 'Revoke'));
      container.appendChild(row);
    }
  } catch (e) { /* ignore */ }
}

async function revokeKey(id) {
  if (!confirm('Revoke this API key?')) return;
  await fetch(API + '/keys/' + id, { method: 'DELETE' });
  loadApiKeys();
}

if (document.getElementById('btnCreateKey')) {
  document.getElementById('btnCreateKey').addEventListener('click', async () => {
    const name = document.getElementById('newKeyName').value.trim();
    const res = await fetch(API + '/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    if (!res.ok) return;
    const data = await res.json();

    // Show the new key (only shown once)
    const container = document.getElementById('apiKeysList');
    const notice = createEl('div', { className: 'new-key-display' });
    notice.appendChild(createEl('div', {}, 'New API Key (copy now, shown only once):'));
    notice.appendChild(createEl('div', { style: 'margin-top:8px;font-weight:bold' }, data.key));
    container.insertBefore(notice, container.firstChild);

    document.getElementById('newKeyName').value = '';
    setTimeout(() => loadApiKeys(), 5000);
  });
}

// ---- Teams ----

async function loadTeams() {
  if (!enterpriseMode) return;
  try {
    const res = await fetch(API + '/teams');
    if (!res.ok) return;
    const teams = await res.json();

    const container = document.getElementById('teamsList');
    clearEl(container);

    if (!teams.length) {
      container.appendChild(createEl('div', { style: 'padding:20px;text-align:center;color:var(--text-muted)' }, 'No teams.'));
      return;
    }

    for (const t of teams) {
      const row = createEl('div', { className: 'team-row' });
      row.appendChild(createEl('span', {}, t.name));
      row.appendChild(createEl('span', { style: 'color:var(--text-muted);font-size:12px' }, 'Created: ' + timeAgo(t.created_at)));
      row.appendChild(createEl('button', { className: 'btn-sm-danger', onclick: () => removeTeam(t.id) }, 'Delete'));
      container.appendChild(row);
    }
  } catch (e) { /* ignore */ }
}

async function removeTeam(id) {
  if (!confirm('Delete this team?')) return;
  await fetch(API + '/teams/' + id, { method: 'DELETE' });
  loadTeams();
}

if (document.getElementById('btnCreateTeam')) {
  document.getElementById('btnCreateTeam').addEventListener('click', async () => {
    const name = document.getElementById('newTeamName').value.trim();
    if (!name) return;
    await fetch(API + '/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    document.getElementById('newTeamName').value = '';
    loadTeams();
  });
}

// ---- Webhooks ----

async function loadWebhooks() {
  if (!enterpriseMode) return;
  try {
    const res = await fetch(API + '/webhooks');
    if (!res.ok) return;
    const webhooks = await res.json();

    const container = document.getElementById('webhooksList');
    clearEl(container);

    if (!webhooks.length) {
      container.appendChild(createEl('div', { style: 'padding:20px;text-align:center;color:var(--text-muted)' }, 'No webhooks.'));
      return;
    }

    for (const w of webhooks) {
      const row = createEl('div', { className: 'webhook-row' });
      row.appendChild(createEl('span', { style: 'font-family:var(--mono);font-size:13px' }, w.url));
      row.appendChild(createEl('span', { className: 'tag' }, w.events));
      row.appendChild(createEl('button', { className: 'btn-sm-danger', onclick: () => removeWebhook(w.id) }, 'Delete'));
      container.appendChild(row);
    }
  } catch (e) { /* ignore */ }
}

async function removeWebhook(id) {
  if (!confirm('Delete this webhook?')) return;
  await fetch(API + '/webhooks/' + id, { method: 'DELETE' });
  loadWebhooks();
}

if (document.getElementById('btnCreateWebhook')) {
  document.getElementById('btnCreateWebhook').addEventListener('click', async () => {
    const url = document.getElementById('newWebhookUrl').value.trim();
    if (!url) return;
    await fetch(API + '/webhooks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, events: 'create,update,delete' })
    });
    document.getElementById('newWebhookUrl').value = '';
    loadWebhooks();
  });
}

// ---- Billing Tab ----

async function loadBilling() {
  if (!enterpriseMode) return;
  try {
    const res = await fetch(API + '/billing/subscription');
    if (!res.ok) return;
    const sub = await res.json();

    const container = document.getElementById('billingInfo');
    clearEl(container);

    const card = createEl('div', { className: 'stat-card' });
    card.appendChild(createEl('h3', {}, 'Current Plan'));
    card.appendChild(createEl('div', { className: 'stat-value' }, (sub.plan || 'free').toUpperCase()));

    const details = createEl('div', { className: 'stat-breakdown' });
    const rows = [
      ['Status', sub.status || 'active'],
      ['Period End', sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString() : 'N/A'],
    ];
    for (const [k, v] of rows) {
      const row = createEl('div', {});
      row.appendChild(createEl('span', {}, k));
      row.appendChild(createEl('span', {}, v));
      details.appendChild(row);
    }
    card.appendChild(details);
    container.appendChild(card);

    // Plans grid
    const plansGrid = document.getElementById('plansGrid');
    clearEl(plansGrid);

    const plans = [
      { name: 'Free', price: '$0/mo', features: ['100 lookups/month', '1 project', 'Local + LAN'] },
      { name: 'Pro', price: '$9.99/mo', features: ['5,000 lookups/month', 'Unlimited projects', 'Cloud sync', 'Priority support'] },
      { name: 'Team', price: '$29.99/mo', features: ['20,000 lookups/month', 'Team sharing', 'Webhooks', 'SSO'] },
      { name: 'Enterprise', price: 'Custom', features: ['Unlimited lookups', 'Dedicated support', 'On-premise option', 'SLA guarantee'] },
    ];

    for (const p of plans) {
      const planCard = createEl('div', { className: 'plan-card' + (p.name.toLowerCase() === (sub.plan || 'free') ? ' current' : '') });
      planCard.appendChild(createEl('h3', {}, p.name));
      planCard.appendChild(createEl('div', { className: 'plan-price' }, p.price));
      const features = createEl('div', { className: 'plan-features' });
      for (const f of p.features) {
        features.appendChild(createEl('div', {}, '- ' + f));
      }
      planCard.appendChild(features);
      plansGrid.appendChild(planCard);
    }
  } catch (e) { /* ignore */ }
}

// ---- Admin Tab ----

async function loadAdmin() {
  if (!enterpriseMode) return;
  try {
    // Load users
    const usersRes = await fetch(API + '/admin/users');
    if (usersRes.ok) {
      const usersData = await usersRes.json();
      const container = document.getElementById('adminUsersList');
      clearEl(container);

      for (const u of usersData.users) {
        const row = createEl('div', { className: 'user-row' });
        row.appendChild(createEl('span', { className: 'user-email' }, u.email));
        row.appendChild(createEl('span', {}, u.name));
        row.appendChild(createEl('span', { className: 'user-plan' }, u.plan_tier));
        row.appendChild(createEl('span', { className: 'user-role' }, u.role));
        row.appendChild(createEl('span', { style: 'color:var(--text-muted);font-size:12px' }, 'Joined: ' + timeAgo(u.created_at)));
        if (u.is_active) {
          row.appendChild(createEl('button', { className: 'btn-sm-danger', onclick: () => deactivateUserAdmin(u.id) }, 'Deactivate'));
        } else {
          row.appendChild(createEl('span', { style: 'color:var(--danger);font-size:12px' }, 'Inactive'));
        }
        container.appendChild(row);
      }
    }

    // Load stats
    const statsRes = await fetch(API + '/admin/stats');
    if (statsRes.ok) {
      const stats = await statsRes.json();
      const grid = document.getElementById('adminStatsGrid');
      clearEl(grid);

      const totalCard = createEl('div', { className: 'stat-card' });
      totalCard.appendChild(createEl('h3', {}, 'Total Subscriptions'));
      totalCard.appendChild(createEl('div', { className: 'stat-value' }, String(stats.total)));
      grid.appendChild(totalCard);

      if (stats.byPlan && Object.keys(stats.byPlan).length) {
        const planCard = createEl('div', { className: 'stat-card' });
        planCard.appendChild(createEl('h3', {}, 'By Plan'));
        const bd = createEl('div', { className: 'stat-breakdown' });
        for (const [k, v] of Object.entries(stats.byPlan)) {
          const row = createEl('div', {});
          row.appendChild(createEl('span', {}, k));
          row.appendChild(createEl('span', {}, String(v)));
          bd.appendChild(row);
        }
        planCard.appendChild(bd);
        grid.appendChild(planCard);
      }

      if (stats.byStatus && Object.keys(stats.byStatus).length) {
        const statusCard = createEl('div', { className: 'stat-card' });
        statusCard.appendChild(createEl('h3', {}, 'By Status'));
        const bd2 = createEl('div', { className: 'stat-breakdown' });
        for (const [k, v] of Object.entries(stats.byStatus)) {
          const row = createEl('div', {});
          row.appendChild(createEl('span', {}, k));
          row.appendChild(createEl('span', {}, String(v)));
          bd2.appendChild(row);
        }
        statusCard.appendChild(bd2);
        grid.appendChild(statusCard);
      }
    }
  } catch (e) { /* ignore */ }
}

async function deactivateUserAdmin(id) {
  if (!confirm('Deactivate this user?')) return;
  await fetch(API + '/admin/users/' + id, { method: 'DELETE' });
  loadAdmin();
}

// Update tab navigation for enterprise tabs
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.removeEventListener('click', btn._handler);
  btn._handler = () => {
    if (btn.dataset.tab === 'account') { loadApiKeys(); loadTeams(); loadWebhooks(); }
    if (btn.dataset.tab === 'billing') loadBilling();
    if (btn.dataset.tab === 'admin') loadAdmin();
  };
  btn.addEventListener('click', btn._handler);
});

// ==========================================
// Phase 4: Graph Visualization
// ==========================================

let graphData = null;

document.getElementById('btnLoadGraph').addEventListener('click', loadGraph);

async function loadGraph() {
  const memId = document.getElementById('graphMemoryId').value.trim();
  const depth = document.getElementById('graphDepth').value;
  const params = new URLSearchParams({ depth });
  if (memId) params.set('id', memId);

  try {
    const res = await fetch(API + '/graph?' + params);
    if (!res.ok) return;
    graphData = await res.json();

    const info = document.getElementById('graphInfo');
    info.textContent = graphData.nodes.length + ' nodes, ' + graphData.edges.length + ' edges';
    drawGraph();
  } catch (e) {
    document.getElementById('graphInfo').textContent = 'Failed to load graph.';
  }
}

function drawGraph() {
  const canvas = document.getElementById('graphCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  if (!graphData || !graphData.nodes.length) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#8b949e';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No graph data. Add some memories with relations first.', W / 2, H / 2);
    return;
  }

  // Assign initial positions in a circle
  const nodes = graphData.nodes.map((n, i) => ({
    ...n,
    x: W / 2 + Math.cos(2 * Math.PI * i / graphData.nodes.length) * Math.min(W, H) * 0.35,
    y: H / 2 + Math.sin(2 * Math.PI * i / graphData.nodes.length) * Math.min(W, H) * 0.35,
    vx: 0, vy: 0,
  }));
  const nodeMap = {};
  nodes.forEach(n => nodeMap[n.id] = n);

  const edges = graphData.edges.filter(e => nodeMap[e.source] && nodeMap[e.target]);

  // Simple force-directed layout (50 iterations)
  for (let iter = 0; iter < 60; iter++) {
    // Repulsion between all nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const force = 5000 / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        nodes[i].vx -= fx; nodes[i].vy -= fy;
        nodes[j].vx += fx; nodes[j].vy += fy;
      }
    }

    // Attraction along edges
    for (const e of edges) {
      const s = nodeMap[e.source];
      const t = nodeMap[e.target];
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const force = (dist - 120) * 0.01;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      s.vx += fx; s.vy += fy;
      t.vx -= fx; t.vy -= fy;
    }

    // Center gravity
    for (const n of nodes) {
      n.vx += (W / 2 - n.x) * 0.001;
      n.vy += (H / 2 - n.y) * 0.001;
    }

    // Apply velocity with damping
    for (const n of nodes) {
      n.vx *= 0.85; n.vy *= 0.85;
      n.x += n.vx; n.y += n.vy;
      n.x = Math.max(40, Math.min(W - 40, n.x));
      n.y = Math.max(40, Math.min(H - 40, n.y));
    }
  }

  // Draw
  ctx.clearRect(0, 0, W, H);

  // Edges
  for (const e of edges) {
    const s = nodeMap[e.source];
    const t = nodeMap[e.target];
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(t.x, t.y);
    ctx.strokeStyle = 'rgba(88, 166, 255, ' + (0.2 + (e.similarity_score || 0) * 0.5) + ')';
    ctx.lineWidth = 1 + (e.similarity_score || 0) * 2;
    ctx.stroke();

    // Edge label
    if (e.relation_type) {
      const mx = (s.x + t.x) / 2;
      const my = (s.y + t.y) / 2;
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#8b949e';
      ctx.textAlign = 'center';
      ctx.fillText(e.relation_type, mx, my - 4);
    }
  }

  // Category colors
  const catColors = {
    user_preference: '#d29922',
    implementation: '#58a6ff',
    troubleshooting: '#f85149',
    component_context: '#3fb950',
    project_overview: '#bc8cff',
    incident_rca: '#f78166',
    general: '#8b949e',
  };

  // Nodes
  for (const n of nodes) {
    const radius = 8 + (n.importance || 0.5) * 12;
    const color = catColors[n.category] || catColors.general;

    ctx.beginPath();
    ctx.arc(n.x, n.y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.8;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (n.is_pinned) {
      ctx.strokeStyle = '#d29922';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Label
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#e6edf3';
    ctx.textAlign = 'center';
    const label = n.content.length > 30 ? n.content.slice(0, 30) + '...' : n.content;
    ctx.fillText(label, n.x, n.y + radius + 14);
  }
}

// ==========================================
// Phase 4: Backup Management
// ==========================================

async function loadBackups() {
  try {
    const res = await fetch(API + '/backups');
    if (!res.ok) return;
    const backups = await res.json();

    const container = document.getElementById('backupsList');
    clearEl(container);

    if (!backups.length) {
      container.appendChild(createEl('div', { style: 'padding:20px;text-align:center;color:var(--text-muted)' }, 'No backups yet.'));
      return;
    }

    for (const b of backups) {
      const row = createEl('div', { className: 'backup-row' });
      row.appendChild(createEl('span', { className: 'backup-name' }, b.filename));
      row.appendChild(createEl('span', { className: 'backup-info' }, (b.size_bytes / 1024 / 1024).toFixed(2) + ' MB'));
      row.appendChild(createEl('span', { className: 'backup-info' }, b.memory_count + ' memories'));
      row.appendChild(createEl('span', { className: 'backup-info' }, timeAgo(b.created_at)));
      row.appendChild(createEl('button', {
        className: 'btn btn-sm',
        onclick: () => restoreBackup(b.filename)
      }, 'Restore'));
      container.appendChild(row);
    }
  } catch (e) { /* ignore */ }
}

document.getElementById('btnCreateBackup').addEventListener('click', async () => {
  try {
    const res = await fetch(API + '/backup', { method: 'POST' });
    if (!res.ok) {
      const err = await res.json();
      alert('Backup failed: ' + (err.error || 'unknown'));
      return;
    }
    const data = await res.json();
    alert('Backup created: ' + data.filename);
    loadBackups();
  } catch (e) {
    alert('Backup failed.');
  }
});

async function restoreBackup(filename) {
  if (!confirm('Restore from backup "' + filename + '"? A safety backup will be created first.')) return;
  try {
    const res = await fetch(API + '/restore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename })
    });
    if (!res.ok) {
      const err = await res.json();
      alert('Restore failed: ' + (err.error || 'unknown'));
      return;
    }
    alert('Restored successfully. Reloading...');
    window.location.reload();
  } catch (e) {
    alert('Restore failed.');
  }
}

// ==========================================
// Phase 4: Enhanced Analytics
// ==========================================

async function loadAnalytics() {
  const grid = document.getElementById('statsGrid');

  // Load lifecycle data
  try {
    const res = await fetch(API + '/analytics/lifecycle');
    if (res.ok) {
      const lc = await res.json();

      const lifecycleCard = createEl('div', { className: 'stat-card' });
      lifecycleCard.appendChild(createEl('h3', {}, 'Memory Lifecycle'));
      const bd = createEl('div', { className: 'stat-breakdown' });
      const lcRows = [
        ['Created Today', lc.created_today],
        ['Updated Today', lc.updated_today],
        ['Deleted Today', lc.deleted_today],
        ['Active Total', lc.active_total],
        ['Avg Version', lc.avg_version],
        ['Avg Importance', lc.avg_importance],
        ['Pinned', lc.pinned_count],
      ];
      for (const [k, v] of lcRows) {
        const row = createEl('div', {});
        row.appendChild(createEl('span', {}, k));
        row.appendChild(createEl('span', {}, String(v)));
        bd.appendChild(row);
      }
      lifecycleCard.appendChild(bd);
      grid.appendChild(lifecycleCard);

      // Most accessed
      if (lc.most_accessed && lc.most_accessed.length) {
        const maCard = createEl('div', { className: 'stat-card' });
        maCard.appendChild(createEl('h3', {}, 'Most Accessed'));
        const maBd = createEl('div', { className: 'stat-breakdown' });
        for (const m of lc.most_accessed.slice(0, 5)) {
          const row = createEl('div', {});
          const label = m.content.length > 40 ? m.content.slice(0, 40) + '...' : m.content;
          row.appendChild(createEl('span', {}, label));
          row.appendChild(createEl('span', {}, m.access_count + ' views'));
          maBd.appendChild(row);
        }
        maCard.appendChild(maBd);
        grid.appendChild(maCard);
      }
    }
  } catch (e) { /* ignore */ }

  // Popular queries
  try {
    const res = await fetch(API + '/analytics/queries');
    if (res.ok) {
      const queries = await res.json();
      if (queries.length) {
        const card = createEl('div', { className: 'stat-card' });
        card.appendChild(createEl('h3', {}, 'Top Search Queries'));
        const bd = createEl('div', { className: 'stat-breakdown' });
        for (const q of queries.slice(0, 10)) {
          const row = createEl('div', {});
          row.appendChild(createEl('span', {}, q.query));
          row.appendChild(createEl('span', {}, String(q.count)));
          bd.appendChild(row);
        }
        card.appendChild(bd);
        grid.appendChild(card);
      }
    }
  } catch (e) { /* ignore */ }

  // Agent activity
  try {
    const res = await fetch(API + '/analytics/agents');
    if (res.ok) {
      const agents = await res.json();
      if (agents.length) {
        const card = createEl('div', { className: 'stat-card' });
        card.appendChild(createEl('h3', {}, 'Agent Activity'));
        const bd = createEl('div', { className: 'stat-breakdown' });
        for (const a of agents) {
          const row = createEl('div', {});
          row.appendChild(createEl('span', {}, a.agent_name));
          row.appendChild(createEl('span', {}, a.action_count + ' actions'));
          bd.appendChild(row);
        }
        card.appendChild(bd);
        grid.appendChild(card);
      }
    }
  } catch (e) { /* ignore */ }
}

// Enhance loadStats to also load analytics
const _origLoadStats = loadStats;
loadStats = async function() {
  await _origLoadStats();
  await loadAnalytics();
};

// Init
checkEnterprise();
loadFilters();
loadMemories();
