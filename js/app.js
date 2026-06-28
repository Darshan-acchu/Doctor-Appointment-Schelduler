// ============================================
// Doctor Appointment Scheduler - Frontend JS
// SOA-Based Web Services Project
// ============================================

const API = 'http://localhost:5000/api';

// ============ AUTH STATE ============
let currentUser = JSON.parse(localStorage.getItem('dap_user') || 'null');
let currentToken = localStorage.getItem('dap_token') || null;

// ============ UTILITY ============
function showToast(msg, type = 'default') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(() => t.className = '', 3000);
}

function showAlert(el, msg, type = 'error') {
  el.textContent = msg;
  el.className = `alert ${type === 'error' ? 'alert-error' : 'alert-success'} show`;
  setTimeout(() => el.className = 'alert', 4000);
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  btn._original = btn._original || btn.innerHTML;
  btn.innerHTML = loading ? '<span class="spinner"></span> Loading...' : btn._original;
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hr = parseInt(h);
  return `${hr % 12 || 12}:${m} ${hr < 12 ? 'AM' : 'PM'}`;
}

async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (currentToken) headers['Authorization'] = `Bearer ${currentToken}`;
  const res = await fetch(API + url, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ============ NAVIGATION ============
function navigateTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
  const link = document.querySelector(`[data-page="${pageId}"]`);
  if (link) link.classList.add('active');
  window.scrollTo(0, 0);
}

function updateNavbar() {
  const guestNav = document.getElementById('guest-nav');
  const authNav = document.getElementById('auth-nav');
  const userDisplay = document.getElementById('user-display');

  if (currentUser) {
    guestNav.style.display = 'none';
    authNav.style.display = 'flex';
    userDisplay.textContent = `👤 ${currentUser.name}`;
  } else {
    guestNav.style.display = 'flex';
    authNav.style.display = 'none';
  }
}

function logout() {
  localStorage.removeItem('dap_user');
  localStorage.removeItem('dap_token');
  currentUser = null;
  currentToken = null;
  updateNavbar();
  navigateTo('home');
  showToast('Logged out successfully');
}

// ============ AUTH ============
function openAuthModal(type) {
  document.getElementById('auth-modal').classList.add('show');
  switchAuthTab(type || 'patient-login');
}

function closeAuthModal() {
  document.getElementById('auth-modal').classList.remove('show');
}

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.auth-form').forEach(f => f.style.display = 'none');
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.getElementById(tab + '-form').style.display = 'block';
}

async function handleLogin(e, role) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const alertEl = form.querySelector('.alert');
  const email = form.querySelector('[name="email"]').value;
  const password = form.querySelector('[name="password"]').value;

  setLoading(btn, true);
  try {
    const data = await apiFetch(`/auth/${role}/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    currentToken = data.token;
    currentUser = data.user;
    localStorage.setItem('dap_token', currentToken);
    localStorage.setItem('dap_user', JSON.stringify(currentUser));
    updateNavbar();
    closeAuthModal();
    showToast(`Welcome back, ${currentUser.name}!`, 'success');
    if (role === 'clinic') loadClinicDashboard();
    else loadPatientDashboard();
    navigateTo(role === 'clinic' ? 'clinic-dashboard' : 'patient-dashboard');
  } catch (err) {
    showAlert(alertEl, err.message);
  } finally {
    setLoading(btn, false);
  }
}

async function handleRegister(e, role) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const alertEl = form.querySelector('.alert');
  const formData = Object.fromEntries(new FormData(form));

  setLoading(btn, true);
  try {
    const data = await apiFetch(`/auth/${role}/register`, {
      method: 'POST',
      body: JSON.stringify(formData)
    });
    currentToken = data.token;
    currentUser = data.user;
    localStorage.setItem('dap_token', currentToken);
    localStorage.setItem('dap_user', JSON.stringify(currentUser));
    updateNavbar();
    closeAuthModal();
    showToast(`Account created! Welcome, ${currentUser.name}!`, 'success');
    navigateTo(role === 'clinic' ? 'clinic-dashboard' : 'patient-dashboard');
  } catch (err) {
    showAlert(alertEl, err.message);
  } finally {
    setLoading(btn, false);
  }
}

// ============ HOME - LOAD CLINICS ============
async function loadClinics() {
  const container = document.getElementById('clinics-grid');
  container.innerHTML = '<div class="loading"><span class="spinner"></span> Loading clinics...</div>';
  try {
    const { data } = await apiFetch('/clinics');
    if (!data.length) {
      container.innerHTML = '<div class="empty-state"><div class="icon">🏥</div><p>No clinics available</p></div>';
      return;
    }
    container.innerHTML = data.map(c => `
      <div class="card">
        <div class="card-header">
          <div class="card-icon">🏥</div>
          <span class="badge badge-primary">${c.specialty || 'General'}</span>
        </div>
        <div class="card-title">${c.name}</div>
        <div class="card-body" style="margin-top:0.5rem">
          <div style="margin-bottom:0.4rem">📍 ${c.address || 'Location not specified'}</div>
          <div style="margin-bottom:0.4rem">📞 ${c.phone || 'N/A'}</div>
          <div style="margin-bottom:0.9rem;font-size:0.82rem;font-family:monospace;color:var(--primary)">
            🔗 WSDL: <a href="http://localhost:5000/api/wsdl/${c.id}" target="_blank" style="color:var(--primary)">View WSDL</a>
          </div>
        </div>
        <button class="btn btn-primary btn-full" onclick="openBookingFlow(${c.id}, '${c.name}')">
          📅 Book Appointment
        </button>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="icon">⚠️</div><p>${err.message}</p></div>`;
  }
}

// ============ BOOKING FLOW ============
let bookingState = { clinicId: null, clinicName: null, doctorId: null, slotId: null };

async function openBookingFlow(clinicId, clinicName) {
  if (!currentUser || currentUser.role !== 'patient') {
    showToast('Please login as a patient to book appointments', 'error');
    openAuthModal('patient-login');
    return;
  }
  bookingState = { clinicId, clinicName, doctorId: null, slotId: null };
  document.getElementById('booking-modal').classList.add('show');
  document.getElementById('booking-clinic-name').textContent = clinicName;
  loadBookingDoctors(clinicId);
  showBookingStep(1);
}

function closeBookingModal() {
  document.getElementById('booking-modal').classList.remove('show');
}

function showBookingStep(step) {
  document.querySelectorAll('.booking-step').forEach(s => s.style.display = 'none');
  document.getElementById(`booking-step-${step}`).style.display = 'block';
}

async function loadBookingDoctors(clinicId) {
  const container = document.getElementById('booking-doctors');
  container.innerHTML = '<div class="loading"><span class="spinner"></span> Loading doctors...</div>';
  try {
    const { data } = await apiFetch(`/doctors/clinic/${clinicId}`);
    if (!data.length) {
      container.innerHTML = '<p style="color:var(--text-muted)">No doctors available at this clinic.</p>';
      return;
    }
    container.innerHTML = data.map(d => `
      <div class="card" style="cursor:pointer;margin-bottom:0.8rem" onclick="selectDoctor(${d.id}, '${d.name}')">
        <div style="display:flex;gap:1rem;align-items:center">
          <div class="card-icon">👨‍⚕️</div>
          <div>
            <div class="card-title">${d.name}</div>
            <div class="card-subtitle">${d.specialty} • ${d.experience_years} yrs exp</div>
            <div style="margin-top:0.3rem"><span class="badge badge-accent">₹${d.consultation_fee}</span></div>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--danger)">${err.message}</p>`;
  }
}

function selectDoctor(doctorId, doctorName) {
  bookingState.doctorId = doctorId;
  document.getElementById('booking-doctor-name').textContent = doctorName;
  showBookingStep(2);
}

async function loadSlots() {
  const date = document.getElementById('booking-date').value;
  if (!date) return;
  const container = document.getElementById('booking-slots');
  container.innerHTML = '<div class="loading"><span class="spinner"></span></div>';
  try {
    const { data } = await apiFetch(`/doctors/${bookingState.doctorId}/slots/${date}`);
    if (!data.length) {
      container.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem">No slots available for this date.</p>';
      return;
    }
    container.innerHTML = '<div class="slots-grid">' + data.map(s => `
      <button class="slot-btn" onclick="selectSlot(${s.id}, '${s.start_time}', this)">
        ${formatTime(s.start_time)}
      </button>
    `).join('') + '</div>';
  } catch (err) {
    container.innerHTML = `<p style="color:var(--danger)">${err.message}</p>`;
  }
}

function selectSlot(slotId, time, btn) {
  document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  bookingState.slotId = slotId;
  document.getElementById('booking-slot-time').textContent = formatTime(time);
}

async function confirmBooking() {
  if (!bookingState.slotId) {
    showToast('Please select a time slot', 'error');
    return;
  }
  const reason = document.getElementById('booking-reason').value;
  const btn = document.getElementById('confirm-booking-btn');
  setLoading(btn, true);
  try {
    const data = await apiFetch('/appointments/book', {
      method: 'POST',
      body: JSON.stringify({ doctor_id: bookingState.doctorId, slot_id: bookingState.slotId, reason })
    });
    closeBookingModal();
    showToast(`Appointment booked! Ref: ${data.data.appointment_uuid.slice(0,8).toUpperCase()}`, 'success');
    loadPatientDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ============ PATIENT DASHBOARD ============
async function loadPatientDashboard() {
  if (!currentUser || currentUser.role !== 'patient') return;
  try {
    const { data } = await apiFetch('/appointments/dashboard');
    document.getElementById('pd-total').textContent = data.total;
    document.getElementById('pd-upcoming').textContent = data.upcoming;
    document.getElementById('pd-completed').textContent = data.completed;
    loadPatientAppointments();
  } catch (err) {
    console.error(err);
  }
}

async function loadPatientAppointments() {
  const tbody = document.getElementById('patient-appointments-body');
  tbody.innerHTML = '<tr><td colspan="6"><div class="loading"><span class="spinner"></span></div></td></tr>';
  try {
    const { data } = await apiFetch('/appointments/my');
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><div class="icon">📅</div><p>No appointments yet</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = data.map(a => `
      <tr>
        <td><strong>${a.doctor_name}</strong><br><small style="color:var(--text-muted)">${a.specialty}</small></td>
        <td>${a.clinic_name}</td>
        <td>${formatDate(a.appointment_date)}</td>
        <td>${formatTime(a.appointment_time)}</td>
        <td><span class="badge badge-${a.status}">${a.status}</span></td>
        <td>
          ${['pending','confirmed'].includes(a.status) ?
            `<button class="btn btn-danger btn-sm" onclick="cancelAppt(${a.id})">Cancel</button>` : '—'}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="color:var(--danger);padding:1rem">${err.message}</td></tr>`;
  }
}

async function cancelAppt(id) {
  if (!confirm('Cancel this appointment?')) return;
  try {
    await apiFetch(`/appointments/cancel/${id}`, { method: 'DELETE' });
    showToast('Appointment cancelled', 'success');
    loadPatientDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============ CLINIC DASHBOARD ============
async function loadClinicDashboard() {
  if (!currentUser || currentUser.role !== 'clinic') return;
  try {
    const { data } = await apiFetch('/clinics/dashboard');
    document.getElementById('cd-doctors').textContent = data.totalDoctors;
    document.getElementById('cd-total').textContent = data.totalAppointments;
    document.getElementById('cd-pending').textContent = data.pendingAppointments;
    document.getElementById('cd-today').textContent = data.todayAppointments;
    loadClinicAppointments();
  } catch (err) { console.error(err); }
}

async function loadClinicAppointments() {
  const tbody = document.getElementById('clinic-appointments-body');
  tbody.innerHTML = '<tr><td colspan="7"><div class="loading"><span class="spinner"></span></div></td></tr>';
  try {
    const { data } = await apiFetch('/clinics/appointments');
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><div class="icon">📅</div><p>No appointments yet</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = data.map(a => `
      <tr>
        <td>${a.patient_name}<br><small style="color:var(--text-muted)">${a.patient_phone || ''}</small></td>
        <td>${a.doctor_name}</td>
        <td>${formatDate(a.appointment_date)}</td>
        <td>${formatTime(a.appointment_time)}</td>
        <td><span class="badge badge-${a.status}">${a.status}</span></td>
        <td>${a.reason || '—'}</td>
        <td>
          <select class="form-control" style="padding:0.3rem;font-size:0.8rem;width:auto" onchange="updateApptStatus(${a.id}, this.value)">
            <option value="">Change</option>
            <option value="confirmed">Confirm</option>
            <option value="completed">Complete</option>
            <option value="cancelled">Cancel</option>
          </select>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);padding:1rem">${err.message}</td></tr>`;
  }
}

async function updateApptStatus(id, status) {
  if (!status) return;
  try {
    await apiFetch(`/clinics/appointments/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    showToast(`Appointment ${status}`, 'success');
    loadClinicDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============ DOCTORS MANAGEMENT ============
async function loadClinicDoctors() {
  if (!currentUser || currentUser.role !== 'clinic') return;
  const container = document.getElementById('clinic-doctors-grid');
  container.innerHTML = '<div class="loading"><span class="spinner"></span></div>';
  try {
    const { data } = await apiFetch(`/doctors/clinic/${currentUser.id}`);
    if (!data.length) {
      container.innerHTML = '<div class="empty-state"><div class="icon">👨‍⚕️</div><p>No doctors added yet. Add your first doctor!</p></div>';
      return;
    }
    container.innerHTML = data.map(d => `
      <div class="card">
        <div class="card-header">
          <div class="card-icon">👨‍⚕️</div>
          <button class="btn btn-danger btn-sm" onclick="deleteDoctor(${d.id})">Remove</button>
        </div>
        <div class="card-title">${d.name}</div>
        <div style="margin:0.3rem 0"><span class="badge badge-primary">${d.specialty}</span></div>
        <div class="card-body" style="margin-top:0.6rem">
          <div>🎓 ${d.qualification || 'N/A'}</div>
          <div>⏳ ${d.experience_years} years experience</div>
          <div>💰 ₹${d.consultation_fee} consultation fee</div>
          <div>📅 ${d.available_days}</div>
        </div>
        <button class="btn btn-outline btn-full" style="margin-top:1rem" onclick="openGenerateSlots(${d.id}, '${d.name}')">
          🕐 Generate Slots
        </button>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

function openAddDoctorModal() {
  document.getElementById('add-doctor-modal').classList.add('show');
}
function closeAddDoctorModal() {
  document.getElementById('add-doctor-modal').classList.remove('show');
}

async function handleAddDoctor(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  const alertEl = form.querySelector('.alert');
  setLoading(btn, true);
  try {
    await apiFetch('/doctors', {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    showToast('Doctor added successfully!', 'success');
    closeAddDoctorModal();
    form.reset();
    loadClinicDoctors();
  } catch (err) {
    showAlert(alertEl, err.message);
  } finally {
    setLoading(btn, false);
  }
}

async function deleteDoctor(id) {
  if (!confirm('Remove this doctor?')) return;
  try {
    await apiFetch(`/doctors/${id}`, { method: 'DELETE' });
    showToast('Doctor removed', 'success');
    loadClinicDoctors();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ============ GENERATE SLOTS ============
let slotDoctorId = null;
function openGenerateSlots(doctorId, name) {
  slotDoctorId = doctorId;
  document.getElementById('slot-doctor-name').textContent = name;
  document.getElementById('generate-slots-modal').classList.add('show');
}
function closeGenerateSlotsModal() {
  document.getElementById('generate-slots-modal').classList.remove('show');
}

async function handleGenerateSlots(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button[type="submit"]');
  setLoading(btn, true);
  try {
    const data = await apiFetch('/doctors/slots/generate', {
      method: 'POST',
      body: JSON.stringify({
        doctor_id: slotDoctorId,
        date: form.querySelector('[name="date"]').value,
        start_time: form.querySelector('[name="start_time"]').value,
        end_time: form.querySelector('[name="end_time"]').value
      })
    });
    showToast(data.message, 'success');
    closeGenerateSlotsModal();
    form.reset();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ============ WSDL VIEWER ============
async function loadWSDLViewer() {
  const container = document.getElementById('wsdl-services-list');
  container.innerHTML = '<div class="loading"><span class="spinner"></span></div>';
  try {
    const { data } = await apiFetch('/wsdl/registry/all');
    container.innerHTML = data.map(s => `
      <div class="card" style="margin-bottom:1rem">
        <div class="card-header">
          <div>
            <div class="card-title">🔧 ${s.service_name}</div>
            <div class="card-subtitle">${s.clinic_name} • ${s.specialty || 'General'}</div>
          </div>
          <span class="badge badge-success">Published</span>
        </div>
        <div style="font-size:0.82rem;color:var(--text-muted);margin:0.5rem 0">
          <strong>WSDL URL:</strong> <code style="background:var(--bg);padding:2px 6px;border-radius:4px">${s.wsdl_url}</code>
        </div>
        <div style="display:flex;gap:0.5rem;margin-top:0.8rem">
          <button class="btn btn-primary btn-sm" onclick="viewWSDL(${s.clinic_id})">📄 View WSDL XML</button>
          <a href="${s.wsdl_url}" target="_blank" class="btn btn-outline btn-sm">🔗 Open Raw</a>
        </div>
        <div id="wsdl-preview-${s.clinic_id}" style="display:none;margin-top:1rem"></div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><p style="color:var(--danger)">${err.message}</p></div>`;
  }
}

async function viewWSDL(clinicId) {
  const preview = document.getElementById(`wsdl-preview-${clinicId}`);
  if (preview.style.display !== 'none') { preview.style.display = 'none'; return; }
  preview.style.display = 'block';
  preview.innerHTML = '<div class="loading"><span class="spinner"></span> Fetching WSDL...</div>';
  try {
    const res = await fetch(`${API}/wsdl/${clinicId}`);
    const xml = await res.text();
    const escaped = xml.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    preview.innerHTML = `<div class="wsdl-viewer"><pre>${escaped}</pre></div>`;
  } catch (err) {
    preview.innerHTML = `<p style="color:var(--danger)">${err.message}</p>`;
  }
}

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
  updateNavbar();

  // Set min date for booking
  const today = new Date().toISOString().split('T')[0];
  const bookingDate = document.getElementById('booking-date');
  if (bookingDate) bookingDate.min = today;

  // Load home page data
  loadClinics();

  // If logged in, load dashboard
  if (currentUser) {
    if (currentUser.role === 'clinic') loadClinicDashboard();
    else loadPatientDashboard();
  }
});
