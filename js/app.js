/**
 * Parish Picnic 2027 — Registration Page Logic
 */
(function () {
  'use strict';

  /* ── Rates (from config.js) ─────────────────────── */
  const ADULT_RATE  = CONFIG.ADULT_RATE;
  const CHILD_RATE  = CONFIG.CHILD_RATE;
  const SCRIPT_URL  = CONFIG.APPS_SCRIPT_URL;

  /* ── DOM refs ───────────────────────────────────── */
  const form          = document.getElementById('regForm');
  const fullNameEl    = document.getElementById('fullName');
  const prayerGrpEl   = document.getElementById('prayerGroup');
  const adultsEl      = document.getElementById('adultsField');
  const childrenEl    = document.getElementById('childrenField');
  const contactEl     = document.getElementById('contactNumber');

  const adultCalcEl   = document.getElementById('adultCalc');
  const childCalcEl   = document.getElementById('childCalc');
  const sumTotalEl    = document.getElementById('sumTotal');
  const sumAmountEl   = document.getElementById('sumAmount');

  const submitBtn     = document.getElementById('submitBtn');
  const submitLabel   = document.getElementById('submitLabel');
  const submitSpinner = document.getElementById('submitSpinner');

  const successPanel  = document.getElementById('successPanel');
  const spDetails     = document.getElementById('spDetails');
  const regAnotherBtn = document.getElementById('regAnotherBtn');

  const errBanner     = document.getElementById('errBanner');
  const errText       = document.getElementById('errText');
  const errClose      = document.getElementById('errClose');

  /* ── Submission guard ───────────────────────────── */
  let isSubmitting = false;

  /* ══════════════════════════════════════════════════
     Init
  ══════════════════════════════════════════════════ */
  function init () {
    populatePrayerGroups();
    bindNumButtons();
    bindCalculation();
    bindForm();
    errClose.addEventListener('click', hideError);
    regAnotherBtn.addEventListener('click', resetToForm);
    updateSummary();
  }

  /* ── Populate prayer group dropdown ────────────── */
  function populatePrayerGroups () {
    CONFIG.PRAYER_GROUPS.forEach(function (group) {
      const opt = document.createElement('option');
      opt.value = group;
      opt.textContent = group;
      prayerGrpEl.appendChild(opt);
    });
  }

  /* ── +/− buttons for number inputs ─────────────── */
  function bindNumButtons () {
    document.getElementById('adultsMinus').addEventListener('click', function () { stepNum(adultsEl, -1); });
    document.getElementById('adultsPlus').addEventListener('click',  function () { stepNum(adultsEl,  1); });
    document.getElementById('childrenMinus').addEventListener('click', function () { stepNum(childrenEl, -1); });
    document.getElementById('childrenPlus').addEventListener('click',  function () { stepNum(childrenEl,  1); });
  }

  function stepNum (input, delta) {
    const current = parseInt(input.value) || 0;
    const next    = Math.max(0, current + delta);
    input.value   = next;
    updateSummary();
    clearFieldError(input.id === 'adultsField' ? 'adultsErr' : 'childrenErr');
    clearWrapError(input.id === 'adultsField' ? 'adultsWrap' : 'childrenWrap');
  }

  /* ── Live calculation ───────────────────────────── */
  function bindCalculation () {
    adultsEl.addEventListener('input', function () { sanitiseNum(adultsEl); updateSummary(); });
    childrenEl.addEventListener('input', function () { sanitiseNum(childrenEl); updateSummary(); });
  }

  function sanitiseNum (el) {
    let v = parseInt(el.value);
    if (isNaN(v) || v < 0) v = 0;
    el.value = v;
  }

  function updateSummary () {
    const adults   = Math.max(0, parseInt(adultsEl.value)   || 0);
    const children = Math.max(0, parseInt(childrenEl.value) || 0);

    const adultAmt    = adults   * ADULT_RATE;
    const childAmt    = children * CHILD_RATE;
    const totalPax    = adults + children;
    const totalAmt    = adultAmt + childAmt;

    adultCalcEl.textContent = adults   + ' × ₹' + fmt(ADULT_RATE) + ' = ₹' + fmt(adultAmt);
    childCalcEl.textContent = children + ' × ₹' + fmt(CHILD_RATE) + ' = ₹' + fmt(childAmt);
    sumTotalEl.textContent  = totalPax;
    sumAmountEl.textContent = '₹' + fmt(totalAmt);
  }

  function fmt (n) {
    return n.toLocaleString('en-IN');
  }

  /* ══════════════════════════════════════════════════
     Form validation
  ══════════════════════════════════════════════════ */
  function validateForm () {
    let valid = true;
    clearAllErrors();

    const name    = fullNameEl.value.trim();
    const group   = prayerGrpEl.value;
    const adults  = parseInt(adultsEl.value) || 0;
    const children= parseInt(childrenEl.value) || 0;
    const contact = contactEl.value.trim();

    if (!name) {
      setError('fullName', 'fullNameErr', 'Please enter your full name.');
      valid = false;
    }
    if (!group) {
      setError('prayerGroup', 'prayerGroupErr', 'Please select your Prayer Group.');
      valid = false;
    }
    if (adults < 0) {
      setWrapError('adultsWrap', 'adultsErr', 'Number of adults cannot be negative.');
      valid = false;
    }
    if (children < 0) {
      setWrapError('childrenWrap', 'childrenErr', 'Number of children cannot be negative.');
      valid = false;
    }
    if (adults + children === 0) {
      setWrapError('adultsWrap', 'adultsErr', 'Please register at least one participant.');
      valid = false;
    }
    if (!contact) {
      setError('contactNumber', 'contactErr', 'Please enter your contact number.');
      valid = false;
    } else if (contact.replace(/\D/g, '').length < 10) {
      setError('contactNumber', 'contactErr', 'Please enter a valid 10-digit mobile number.');
      valid = false;
    }

    return valid;
  }

  function setError (inputId, errId, msg) {
    const el = document.getElementById(inputId);
    if (el) el.classList.add('is-error');
    document.getElementById(errId).textContent = msg;
  }

  function setWrapError (wrapId, errId, msg) {
    const el = document.getElementById(wrapId);
    if (el) el.classList.add('is-error');
    document.getElementById(errId).textContent = msg;
  }

  function clearFieldError (errId) {
    document.getElementById(errId).textContent = '';
  }

  function clearWrapError (wrapId) {
    const el = document.getElementById(wrapId);
    if (el) el.classList.remove('is-error');
  }

  function clearAllErrors () {
    ['fullName','prayerGroup','contactNumber'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove('is-error');
    });
    ['adultsWrap','childrenWrap'].forEach(function (id) {
      clearWrapError(id);
    });
    ['fullNameErr','prayerGroupErr','adultsErr','childrenErr','contactErr'].forEach(function (id) {
      document.getElementById(id).textContent = '';
    });
  }

  /* ══════════════════════════════════════════════════
     Form submission
  ══════════════════════════════════════════════════ */
  function bindForm () {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (isSubmitting) return;
      hideError();
      if (!validateForm()) {
        // scroll to first error
        const firstErr = form.querySelector('.is-error');
        if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      submitRegistration();
    });
  }

  async function submitRegistration () {
    if (SCRIPT_URL === 'YOUR_APPS_SCRIPT_URL_HERE' || !SCRIPT_URL) {
      showError('⚙️ The Google Apps Script URL has not been configured yet. Please follow the deployment instructions in DEPLOYMENT.md to set up the backend.');
      return;
    }

    isSubmitting = true;
    setSubmitLoading(true);

    const adults   = parseInt(adultsEl.value)   || 0;
    const children = parseInt(childrenEl.value) || 0;

    const payload = {
      action:        'register',
      fullName:      fullNameEl.value.trim(),
      prayerGroup:   prayerGrpEl.value,
      adults:        adults,
      children:      children,
      contactNumber: contactEl.value.trim()
    };

    try {
      const res = await fetch(SCRIPT_URL, {
        method:  'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body:    JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('HTTP ' + res.status);

      const data = await res.json();

      if (data.success) {
        showSuccess(data);
      } else {
        showError(data.error || 'Registration failed. Please try again.');
      }
    } catch (err) {
      console.error('Submission error:', err);
      showError('Unable to connect to the server. Please check your internet connection and try again.');
    } finally {
      isSubmitting = false;
      setSubmitLoading(false);
    }
  }

  function setSubmitLoading (loading) {
    submitBtn.disabled      = loading;
    submitLabel.textContent = loading ? 'Submitting…' : '🎉 Submit Registration';
    submitSpinner.style.display = loading ? 'inline-block' : 'none';
  }

  /* ══════════════════════════════════════════════════
     Success / Error display
  ══════════════════════════════════════════════════ */
  function showSuccess (data) {
    const s = data.summary;
    const adultAmt = s.adults   * ADULT_RATE;
    const childAmt = s.children * CHILD_RATE;

    spDetails.innerHTML = rows([
      ['Registration ID',              data.registrationId],
      ['Full Name',                    s.fullName],
      ['Prayer Group',                 s.prayerGroup],
      ['Adults',                       s.adults],
      ['Children (5–10 yrs)',          s.children],
      ['Total Participants',           s.totalParticipants],
      ['Adult Amount',                 '₹' + fmt(adultAmt)],
      ['Children Amount',              '₹' + fmt(childAmt)],
      ['Estimated Total Amount',       '₹' + fmt(s.totalAmount)],
      ['Contact Number',               s.contactNumber],
      ['Registered On',                s.dateTime]
    ]);

    form.style.display    = 'none';
    successPanel.style.display = 'block';
    successPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function rows (pairs) {
    return pairs.map(function (p) {
      return '<div class="sp-row"><span class="sp-k">' + p[0] + '</span><span class="sp-v">' + p[1] + '</span></div>';
    }).join('');
  }

  function showError (msg) {
    errText.textContent         = msg;
    errBanner.style.display     = 'flex';
    errBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function hideError () {
    errBanner.style.display = 'none';
    errText.textContent     = '';
  }

  /* ── Reset form ──────────────────────────────────── */
  function resetToForm () {
    form.reset();
    adultsEl.value   = 1;
    childrenEl.value = 0;
    clearAllErrors();
    hideError();
    updateSummary();

    successPanel.style.display = 'none';
    form.style.display         = 'block';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── Boot ───────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', init);

})();
