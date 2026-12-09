/**
 * Parish Picnic 2027 — Configuration
 * ─────────────────────────────────────────────────────
 *
 * To switch between LOCAL testing and PRODUCTION:
 *
 *   LOCAL (mock API, no internet needed):
 *     APPS_SCRIPT_URL: 'http://localhost:3000/mock-api'
 *     Admin login → username: admin  |  password: admin123
 *
 *   PRODUCTION (real Google Sheet):
 *     APPS_SCRIPT_URL: '<your Apps Script URL below>'
 *     Admin login → credentials set via setupAdminCredentials() in Code.gs
 *
 * To update prayer groups, edit the PRAYER_GROUPS array below.
 */

const CONFIG = {

  // 🔧 Switch this line to 'http://localhost:3000/mock-api' for local testing
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbysTUrDIh_qe7W4LCOSPOYc7eM82p9acINsy0EcWDi6TZJuUBqjAR9LRG1SI8OGqX9z/exec',

  // Pricing
  ADULT_RATE: 1350,
  CHILD_RATE: 675,

  // Event details
  EVENT_DATE:              'Saturday, 09 January 2027',
  VENUE:                   'HONG SAU RESORT, Tavarekere, Magadi Road, Bangalore',
  REGISTRATION_DEADLINE:   '21 December 2026',

  // ✏️  Parish Prayer Groups — add, remove, or rename as needed
  PRAYER_GROUPS: [
    "CV Raman Nagar",
    "Mahadevapura",
    "Ramamurthy Nagar-A",
    "Ramamurthy Nagar-B",
    "Udayanagar"
  ]
};
