const db = require('../config/db');

// Get all clinics (Service Registry - UDDI-like discovery)
const getAllClinics = async (req, res) => {
  try {
    const [clinics] = await db.execute(
      'SELECT id, name, address, phone, email, specialty, description, wsdl_endpoint, is_active, created_at FROM clinics WHERE is_active = TRUE'
    );
    res.json({ success: true, data: clinics });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get clinic by ID
const getClinicById = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, address, phone, email, specialty, description, wsdl_endpoint FROM clinics WHERE id = ? AND is_active = TRUE',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Clinic not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get clinic profile (authenticated)
const getClinicProfile = async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, address, phone, email, specialty, description, wsdl_endpoint FROM clinics WHERE id = ?',
      [req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Clinic not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get clinic dashboard stats
const getClinicDashboard = async (req, res) => {
  try {
    const clinicId = req.user.id;
    const [totalDoctors] = await db.execute('SELECT COUNT(*) as count FROM doctors WHERE clinic_id = ? AND is_active = TRUE', [clinicId]);
    const [totalAppointments] = await db.execute('SELECT COUNT(*) as count FROM appointments WHERE clinic_id = ?', [clinicId]);
    const [pendingAppointments] = await db.execute("SELECT COUNT(*) as count FROM appointments WHERE clinic_id = ? AND status = 'pending'", [clinicId]);
    const [todayAppointments] = await db.execute("SELECT COUNT(*) as count FROM appointments WHERE clinic_id = ? AND appointment_date = CURDATE()", [clinicId]);
    const [recentAppointments] = await db.execute(
      `SELECT a.*, p.name as patient_name, d.name as doctor_name 
       FROM appointments a 
       JOIN patients p ON a.patient_id = p.id 
       JOIN doctors d ON a.doctor_id = d.id 
       WHERE a.clinic_id = ? 
       ORDER BY a.created_at DESC LIMIT 5`,
      [clinicId]
    );
    res.json({
      success: true,
      data: {
        totalDoctors: totalDoctors[0].count,
        totalAppointments: totalAppointments[0].count,
        pendingAppointments: pendingAppointments[0].count,
        todayAppointments: todayAppointments[0].count,
        recentAppointments
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all appointments for clinic
const getClinicAppointments = async (req, res) => {
  try {
    const [appointments] = await db.execute(
      `SELECT a.*, p.name as patient_name, p.phone as patient_phone, d.name as doctor_name, d.specialty 
       FROM appointments a 
       JOIN patients p ON a.patient_id = p.id 
       JOIN doctors d ON a.doctor_id = d.id 
       WHERE a.clinic_id = ? 
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: appointments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update appointment status
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;
    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status.' });

    const [appt] = await db.execute('SELECT * FROM appointments WHERE id = ? AND clinic_id = ?', [id, req.user.id]);
    if (appt.length === 0) return res.status(404).json({ success: false, message: 'Appointment not found.' });

    await db.execute('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);

    // If cancelled, free up slot
    if (status === 'cancelled') {
      await db.execute('UPDATE time_slots SET is_booked = FALSE WHERE id = ?', [appt[0].slot_id]);
    }
    res.json({ success: true, message: `Appointment ${status} successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllClinics, getClinicById, getClinicProfile, getClinicDashboard, getClinicAppointments, updateAppointmentStatus };
