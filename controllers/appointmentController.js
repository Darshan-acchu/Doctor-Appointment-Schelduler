const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

// Book appointment (patient)
const bookAppointment = async (req, res) => {
  try {
    const { doctor_id, slot_id, reason } = req.body;
    const patient_id = req.user.id;

    if (!doctor_id || !slot_id)
      return res.status(400).json({ success: false, message: 'Doctor and slot are required.' });

    // Check slot availability
    const [slot] = await db.execute('SELECT * FROM time_slots WHERE id = ? AND is_booked = FALSE AND is_blocked = FALSE', [slot_id]);
    if (slot.length === 0)
      return res.status(409).json({ success: false, message: 'Slot is no longer available.' });

    // Get doctor info
    const [doctor] = await db.execute('SELECT * FROM doctors WHERE id = ?', [doctor_id]);
    if (doctor.length === 0) return res.status(404).json({ success: false, message: 'Doctor not found.' });

    const appointment_uuid = uuidv4();
    const [result] = await db.execute(
      'INSERT INTO appointments (appointment_uuid, patient_id, doctor_id, clinic_id, slot_id, appointment_date, appointment_time, reason, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [appointment_uuid, patient_id, doctor_id, doctor[0].clinic_id, slot_id, slot[0].slot_date, slot[0].start_time, reason || null, 'pending']
    );

    // Mark slot as booked
    await db.execute('UPDATE time_slots SET is_booked = TRUE WHERE id = ?', [slot_id]);

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      data: { id: result.insertId, appointment_uuid, status: 'pending' }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get patient's appointments
const getPatientAppointments = async (req, res) => {
  try {
    const [appointments] = await db.execute(
      `SELECT a.*, d.name as doctor_name, d.specialty, c.name as clinic_name, c.address as clinic_address
       FROM appointments a 
       JOIN doctors d ON a.doctor_id = d.id 
       JOIN clinics c ON a.clinic_id = c.id 
       WHERE a.patient_id = ? 
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: appointments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Cancel appointment (patient)
const cancelAppointment = async (req, res) => {
  try {
    const [appt] = await db.execute(
      "SELECT * FROM appointments WHERE id = ? AND patient_id = ? AND status NOT IN ('cancelled','completed')",
      [req.params.id, req.user.id]
    );
    if (appt.length === 0)
      return res.status(404).json({ success: false, message: 'Appointment not found or cannot be cancelled.' });

    await db.execute("UPDATE appointments SET status = 'cancelled' WHERE id = ?", [req.params.id]);
    await db.execute('UPDATE time_slots SET is_booked = FALSE WHERE id = ?', [appt[0].slot_id]);

    res.json({ success: true, message: 'Appointment cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get appointment by UUID (for reference)
const getAppointmentByUUID = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT a.*, p.name as patient_name, p.phone as patient_phone,
              d.name as doctor_name, d.specialty, c.name as clinic_name
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       JOIN clinics c ON a.clinic_id = c.id
       WHERE a.appointment_uuid = ?`,
      [req.params.uuid]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get patient dashboard stats
const getPatientDashboard = async (req, res) => {
  try {
    const patientId = req.user.id;
    const [total] = await db.execute('SELECT COUNT(*) as count FROM appointments WHERE patient_id = ?', [patientId]);
    const [upcoming] = await db.execute("SELECT COUNT(*) as count FROM appointments WHERE patient_id = ? AND status IN ('pending','confirmed') AND appointment_date >= CURDATE()", [patientId]);
    const [completed] = await db.execute("SELECT COUNT(*) as count FROM appointments WHERE patient_id = ? AND status = 'completed'", [patientId]);
    const [recent] = await db.execute(
      `SELECT a.*, d.name as doctor_name, d.specialty, c.name as clinic_name 
       FROM appointments a JOIN doctors d ON a.doctor_id = d.id JOIN clinics c ON a.clinic_id = c.id 
       WHERE a.patient_id = ? ORDER BY a.created_at DESC LIMIT 5`,
      [patientId]
    );
    res.json({ success: true, data: { total: total[0].count, upcoming: upcoming[0].count, completed: completed[0].count, recent } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { bookAppointment, getPatientAppointments, cancelAppointment, getAppointmentByUUID, getPatientDashboard };
