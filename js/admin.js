/**
 * Parish Picnic 2027 — Admin Dashboard Logic
 */
(function () {
  'use strict';

  const SCRIPT_URL = CONFIG.APPS_SCRIPT_URL;
  const TOKEN_KEY  = 'pp2027_admin_token';
  const PAGE_SIZE  = 20;

  /* ── State ──────────────────────────────────────── */
  let allRegs     = [];
  let filteredRegs = [];
  let currentPage = 1;
  let sortCol     = 'dateTime';
  let sortDir     = 'desc';   // 'asc' | 'desc'
  let summary     = {};

  /* ── DOM refs ───────────────────────────────────── */
  const loginOverlay  = document.getElementById('loginOverlay');
  const loginForm     = document.getElementById('loginForm');
  const loginUserEl   = document.getElementById('loginUser');
  const loginPassEl   = document.getElementById('loginPass');
  const loginErrEl    = document.getElementById('loginErr');
  const loginBtn      = document.getElementById('loginBtn');
  const loginLabel    = document.getElementById('loginLabel');
  const loginSpinner  = document.getElementById('loginSpinner');

  const dashboard     = document.getElementById('dashboard');
  const dashLoader    = document.getElementById('dashLoader');
  const dashError     = document.getElementById('dashError');
  const dashErrText   = document.getElementById('dashErrText');
  const dashContent   = document.getElementById('dashContent');
  const lastUpdated   = document.getElementById('lastUpdated');

  const statRegs      = document.getElementById('statRegs');
  const statAdults    = document.getElementById('statAdults');
  const statChildren  = document.getElementById('statChildren');
  const statPax       = document.getElementById('statPax');
  const statAmount    = document.getElementById('statAmount');

  const searchInput   = document.getElementById('searchInput');
  const groupFilter   = document.getElementById('groupFilter');
  const exportBtn     = document.getElementById('exportBtn');
  const regBody       = document.getElementById('regBody');
  const pgInfo        = document.getElementById('pgInfo');
  const pgBtns        = document.getElementById('pgBtns');
  const groupBody     = document.getElementById('groupBody');

  const detailModal   = document.getElementById('detailModal');
  const modalBody     = document.getElementById('modalBody');
  const modalClose    = document.getElementById('modalClose');
  const modalTitle    = document.getElementById('modalTitle');

  const refreshBtn    = document.getElementById('refreshBtn');
  const logoutBtn     = document.getElementById('logoutBtn');

  /* ════════════════════════════════════════════════════
     BOOT
  ════════════════════════════════════════════════════ */
  function init () {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (token) {
      showDashboard();
      loadData(token);
    } else {
      showLogin();
    }

    loginForm.addEventListener('submit', handleLogin);
    refreshBtn.addEventListener('click', handleRefresh);
    logoutBtn.addEventListener('click', handleLogout);
    searchInput.addEventListener('input', applyFilters);
    groupFilter.addEventListener('change', applyFilters);
    exportBtn.addEventListener('click', exportCSV);
    modalClose.addEventListener('click', closeModal);
    detailModal.addEventListener('click', function (e) {
      if (e.target === detailModal) closeModal();
    });

    // Sort on header click
    document.querySelectorAll('#regTable thead th[data-col]').forEach(function (th) {
      th.addEventListener('click', function () {
        const col = th.dataset.col;
        if (sortCol === col) {
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortCol = col;
          sortDir = 'asc';
        }
        applySortHighlight();
        applyFilters();
      });
    });

    // ESC closes modal
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
    });
  }

  /* ════════════════════════════════════════════════════
     AUTH
  ════════════════════════════════════════════════════ */
  function showLogin () {
    loginOverlay.style.display = 'flex';
    dashboard.style.display    = 'none';
    loginUserEl.focus();
  }

  function showDashboard () {
    loginOverlay.style.display = 'none';
    dashboard.style.display    = 'block';
  }

  async function handleLogin (e) {
    e.preventDefault();
    loginErrEl.textContent = '';

    const username = loginUserEl.value.trim();
    const password = loginPassEl.value;

    if (!username || !password) {
      loginErrEl.textContent = 'Please enter username and password.';
      return;
    }

    if (SCRIPT_URL === 'YOUR_APPS_SCRIPT_URL_HERE' || !SCRIPT_URL) {
      loginErrEl.textContent = 'Apps Script URL not configured. See DEPLOYMENT.md.';
      return;
    }

    setLoginLoading(true);

    try {
      const res = await fetch(SCRIPT_URL, {
        method:  'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body:    JSON.stringify({ action: 'adminLogin', username: username, password: password })
      });

      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      if (data.success && data.token) {
        sessionStorage.setItem(TOKEN_KEY, data.token);
        showDashboard();
        loadData(data.token);
      } else {
        loginErrEl.textContent = data.error || 'Login failed. Please try again.';
      }
    } catch (err) {
      console.error('Login error:', err);
      loginErrEl.textContent = 'Connection error. Please check your internet and try again.';
    } finally {
      setLoginLoading(false);
    }
  }

  function setLoginLoading (loading) {
    loginBtn.disabled          = loading;
    loginLabel.textContent     = loading ? 'Logging in…' : '🔓 Login';
    loginSpinner.style.display = loading ? 'inline-block' : 'none';
  }

  function handleLogout () {
    sessionStorage.removeItem(TOKEN_KEY);
    allRegs      = [];
    filteredRegs = [];
    showLogin();
  }

  function handleRefresh () {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) { handleLogout(); return; }
    loadData(token);
  }

  /* ════════════════════════════════════════════════════
     DATA LOADING
  ════════════════════════════════════════════════════ */
  async function loadData (token) {
    showLoader(true);
    hideDashError();

    try {
      const url = SCRIPT_URL + '?action=getData&token=' + encodeURIComponent(token);
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();

      if (!data.success) {
        if (data.error && data.error.toLowerCase().includes('unauthorized')) {
          sessionStorage.removeItem(TOKEN_KEY);
          showLogin();
          return;
        }
        throw new Error(data.error || 'Failed to load data.');
      }

      allRegs  = data.registrations || [];
      summary  = data.summary       || {};

      populateGroupFilter();
      updateSummaryCards();
      applyFilters();
      buildGroupSummary();

      const now = new Date();
      lastUpdated.textContent = 'Updated: ' + now.toLocaleTimeString('en-IN');
      dashContent.style.display = 'block';

    } catch (err) {
      console.error('Load error:', err);
      showDashError(err.message || 'Failed to load registration data.');
    } finally {
      showLoader(false);
    }
  }

  function showLoader (show) {
    dashLoader.style.display = show ? 'flex' : 'none';
  }

  function showDashError (msg) {
    dashErrText.textContent   = msg;
    dashError.style.display   = 'flex';
  }

  function hideDashError () {
    dashError.style.display = 'none';
  }

  /* ════════════════════════════════════════════════════
     SUMMARY CARDS
  ════════════════════════════════════════════════════ */
  function updateSummaryCards () {
    statRegs.textContent     = fmt(summary.totalRegistrations || 0);
    statAdults.textContent   = fmt(summary.totalAdults        || 0);
    statChildren.textContent = fmt(summary.totalChildren      || 0);
    statPax.textContent      = fmt(summary.totalParticipants  || 0);
    statAmount.textContent   = '₹' + fmtMoney(summary.totalAmount || 0);
  }

  /* ════════════════════════════════════════════════════
     FILTER / SEARCH
  ════════════════════════════════════════════════════ */
  function populateGroupFilter () {
    // Keep "All" option, then add unique groups
    const groups = [];
    allRegs.forEach(function (r) {
      if (r.prayerGroup && groups.indexOf(r.prayerGroup) === -1) {
        groups.push(r.prayerGroup);
      }
    });
    groups.sort();

    // Reset dropdown (keep first "All" option)
    while (groupFilter.options.length > 1) groupFilter.remove(1);

    groups.forEach(function (g) {
      const opt = document.createElement('option');
      opt.value = g;
      opt.textContent = g;
      groupFilter.appendChild(opt);
    });
  }

  function applyFilters () {
    const q     = searchInput.value.trim().toLowerCase();
    const grp   = groupFilter.value;

    filteredRegs = allRegs.filter(function (r) {
      const matchSearch = !q ||
        (r.fullName      && r.fullName.toLowerCase().includes(q)) ||
        (r.contactNumber && r.contactNumber.toString().includes(q)) ||
        (r.registrationId && r.registrationId.toLowerCase().includes(q));
      const matchGroup = !grp || r.prayerGroup === grp;
      return matchSearch && matchGroup;
    });

    // Sort
    filteredRegs.sort(function (a, b) {
      let va = a[sortCol], vb = b[sortCol];
      if (typeof va === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      va = (va || '').toString().toLowerCase();
      vb = (vb || '').toString().toLowerCase();
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });

    currentPage = 1;
    renderTable();
    renderPagination();
  }

  /* ════════════════════════════════════════════════════
     TABLE RENDERING
  ════════════════════════════════════════════════════ */
  function renderTable () {
    const start = (currentPage - 1) * PAGE_SIZE;
    const slice = filteredRegs.slice(start, start + PAGE_SIZE);

    if (filteredRegs.length === 0) {
      regBody.innerHTML = '<tr><td colspan="9"><div class="empty-state">' +
        '<span class="e-icon">🔍</span><p>No registrations found.</p></div></td></tr>';
      return;
    }

    regBody.innerHTML = slice.map(function (r, idx) {
      const globalIdx = start + idx;
      return '<tr data-idx="' + globalIdx + '" tabindex="0" role="button" aria-label="View details for ' + esc(r.fullName) + '">' +
        '<td>' + esc(r.registrationId) + '</td>' +
        '<td class="td-name">' + esc(r.fullName) + '</td>' +
        '<td>' + esc(r.prayerGroup) + '</td>' +
        '<td><span class="badge-num">' + r.adults + '</span></td>' +
        '<td><span class="badge-num">' + r.children + '</span></td>' +
        '<td><span class="badge-num badge-total">' + r.totalParticipants + '</span></td>' +
        '<td class="td-amount">₹' + fmtMoney(r.totalAmount) + '</td>' +
        '<td>' + esc(r.contactNumber) + '</td>' +
        '<td class="td-date">' + esc(r.dateTime) + '</td>' +
        '</tr>';
    }).join('');

    // Row click → show modal
    regBody.querySelectorAll('tr[data-idx]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        openModal(filteredRegs[parseInt(tr.dataset.idx)]);
      });
      tr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openModal(filteredRegs[parseInt(tr.dataset.idx)]);
        }
      });
    });
  }

  /* ════════════════════════════════════════════════════
     PAGINATION
  ════════════════════════════════════════════════════ */
  function renderPagination () {
    const total = filteredRegs.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const start = total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const end   = Math.min(currentPage * PAGE_SIZE, total);

    pgInfo.textContent = total === 0
      ? 'No results'
      : 'Showing ' + start + '–' + end + ' of ' + total + ' registrations';

    pgBtns.innerHTML = '';

    // Prev button
    const prev = makePgBtn('‹ Prev', currentPage <= 1);
    prev.addEventListener('click', function () { if (currentPage > 1) { currentPage--; renderTable(); renderPagination(); } });
    pgBtns.appendChild(prev);

    // Page number buttons (show up to 5)
    const range = pageRange(currentPage, pages, 5);
    range.forEach(function (p) {
      if (p === '…') {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'pg-btn';
        ellipsis.textContent = '…';
        ellipsis.style.border = 'none';
        pgBtns.appendChild(ellipsis);
      } else {
        const btn = makePgBtn(p, false);
        if (p === currentPage) btn.classList.add('active');
        btn.addEventListener('click', function () { currentPage = p; renderTable(); renderPagination(); });
        pgBtns.appendChild(btn);
      }
    });

    // Next button
    const next = makePgBtn('Next ›', currentPage >= pages);
    next.addEventListener('click', function () { if (currentPage < pages) { currentPage++; renderTable(); renderPagination(); } });
    pgBtns.appendChild(next);
  }

  function makePgBtn (label, disabled) {
    const btn = document.createElement('button');
    btn.className = 'pg-btn';
    btn.textContent = label;
    btn.disabled = disabled;
    return btn;
  }

  function pageRange (current, total, maxVisible) {
    if (total <= maxVisible) {
      return Array.from({ length: total }, function (_, i) { return i + 1; });
    }
    const pages = [];
    if (current <= 3) {
      for (let i = 1; i <= Math.min(4, total); i++) pages.push(i);
      pages.push('…');
      pages.push(total);
    } else if (current >= total - 2) {
      pages.push(1);
      pages.push('…');
      for (let i = total - 3; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      pages.push('…');
      pages.push(current - 1);
      pages.push(current);
      pages.push(current + 1);
      pages.push('…');
      pages.push(total);
    }
    return pages;
  }

  /* ════════════════════════════════════════════════════
     SORT HIGHLIGHT
  ════════════════════════════════════════════════════ */
  function applySortHighlight () {
    document.querySelectorAll('#regTable thead th[data-col]').forEach(function (th) {
      th.classList.remove('asc', 'desc');
      if (th.dataset.col === sortCol) th.classList.add(sortDir);
    });
  }

  /* ════════════════════════════════════════════════════
     GROUP SUMMARY TABLE
  ════════════════════════════════════════════════════ */
  function buildGroupSummary () {
    const groups = {};

    allRegs.forEach(function (r) {
      const g = r.prayerGroup || 'Unknown';
      if (!groups[g]) groups[g] = { regs: 0, adults: 0, children: 0, pax: 0, amount: 0 };
      groups[g].regs++;
      groups[g].adults   += parseInt(r.adults)           || 0;
      groups[g].children += parseInt(r.children)         || 0;
      groups[g].pax      += parseInt(r.totalParticipants)|| 0;
      groups[g].amount   += parseFloat(r.totalAmount)    || 0;
    });

    const sortedGroups = Object.keys(groups).sort();
    let totalRegs = 0, totalAdults = 0, totalChildren = 0, totalPax = 0, totalAmt = 0;

    groupBody.innerHTML = sortedGroups.map(function (g) {
      const d = groups[g];
      totalRegs     += d.regs;
      totalAdults   += d.adults;
      totalChildren += d.children;
      totalPax      += d.pax;
      totalAmt      += d.amount;
      return '<tr>' +
        '<td style="font-weight:700;">' + esc(g) + '</td>' +
        '<td><span class="badge-num">' + d.regs + '</span></td>' +
        '<td><span class="badge-num">' + d.adults + '</span></td>' +
        '<td><span class="badge-num">' + d.children + '</span></td>' +
        '<td><span class="badge-num badge-total">' + d.pax + '</span></td>' +
        '<td class="td-amount">₹' + fmtMoney(d.amount) + '</td>' +
        '</tr>';
    }).join('') +
    '<tr class="group-total-row">' +
      '<td>TOTAL</td>' +
      '<td>' + totalRegs + '</td>' +
      '<td>' + totalAdults + '</td>' +
      '<td>' + totalChildren + '</td>' +
      '<td>' + totalPax + '</td>' +
      '<td>₹' + fmtMoney(totalAmt) + '</td>' +
    '</tr>';
  }

  /* ════════════════════════════════════════════════════
     DETAIL MODAL
  ════════════════════════════════════════════════════ */
  function openModal (reg) {
    modalTitle.textContent = reg.registrationId || 'Registration Details';
    modalBody.innerHTML = [
      ['Registration ID',          reg.registrationId],
      ['Full Name',                reg.fullName],
      ['Prayer Group',             reg.prayerGroup],
      ['Adults',                   reg.adults],
      ['Children (5–10 yrs)',      reg.children],
      ['Total Participants',       reg.totalParticipants],
      ['Adult Amount',             '₹' + fmtMoney(reg.adultAmount)],
      ['Children Amount',          '₹' + fmtMoney(reg.childrenAmount)],
      ['Estimated Total Amount',   '₹' + fmtMoney(reg.totalAmount)],
      ['Contact Number',           reg.contactNumber],
      ['Registered On',            reg.dateTime]
    ].map(function (pair) {
      return '<div class="modal-row">' +
        '<span class="modal-k">' + pair[0] + '</span>' +
        '<span class="modal-v">' + esc(pair[1]) + '</span>' +
        '</div>';
    }).join('');

    detailModal.classList.add('open');
    modalClose.focus();
  }

  function closeModal () {
    detailModal.classList.remove('open');
  }

  /* ════════════════════════════════════════════════════
     CSV EXPORT
  ════════════════════════════════════════════════════ */
  function exportCSV () {
    if (filteredRegs.length === 0) {
      alert('No registrations to export.');
      return;
    }

    const headers = [
      'Registration ID', 'Registration Date & Time', 'Full Name', 'Prayer Group',
      'Adults', 'Children (5-10 yrs)', 'Total Participants',
      'Adult Amount (Rs)', 'Children Amount (Rs)', 'Estimated Total (Rs)', 'Contact Number'
    ];

    const rows = filteredRegs.map(function (r) {
      return [
        r.registrationId,
        r.dateTime,
        r.fullName,
        r.prayerGroup,
        r.adults,
        r.children,
        r.totalParticipants,
        r.adultAmount,
        r.childrenAmount,
        r.totalAmount,
        r.contactNumber
      ].map(csvCell).join(',');
    });

    const csv = [headers.map(csvCell).join(',')].concat(rows).join('\r\n');
    const BOM  = '\uFEFF';  // UTF-8 BOM so Excel opens it correctly
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    a.href     = url;
    a.download = 'parish-picnic-2027-registrations-' + date + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function csvCell (val) {
    const s = (val === null || val === undefined) ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  /* ════════════════════════════════════════════════════
     HELPERS
  ════════════════════════════════════════════════════ */
  function fmt (n) { return Number(n).toLocaleString('en-IN'); }

  function fmtMoney (n) {
    return Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }

  function esc (s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ── Boot ───────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', init);

})();
