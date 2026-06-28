const db = require('../config/db');

// Get doctors by clinic
const getDoctorsByClinic = async (req, res) => {
  try {
    const [doctors] = await db.execute(
      'SELECT * FROM doctors WHERE clinic_id = ? AND is_active = TRUE',
      [req.params.clinicId]
    );
    res.json({ success: true, data: doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get all doctors
const getAllDoctors = async (req, res) => {
  try {
    const [doctors] = await db.execute(
      `SELECT d.*, c.name as clinic_name, c.address as clinic_address 
       FROM doctors d 
       JOIN clinics c ON d.clinic_id = c.id 
       WHERE d.is_active = TRUE AND c.is_active = TRUE`
    );
    res.json({ success: true, data: doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get doctor by ID
const getDoctorById = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT d.*, c.name as clinic_name, c.address as clinic_address, c.phone as clinic_phone 
       FROM doctors d JOIN clinics c ON d.clinic_id = c.id 
       WHERE d.id = ? AND d.is_active = TRUE`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Doctor not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Add doctor (clinic only)
const addDoctor = async (req, res) => {
  try {
    const { name, specialty, qualification, experience_years, consultation_fee, bio, available_days, slot_duration_minutes } = req.body;
    if (!name || !specialty) return res.status(400).json({ success: false, message: 'Name and specialty are required.' });

    const [result] = await db.execute(
      'INSERT INTO doctors (clinic_id, name, specialty, qualification, experience_years, consultation_fee, bio, available_days, slot_duration_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, specialty, qualification || null, experience_years || 0, consultation_fee || 0, bio || null, available_days || 'Mon,Tue,Wed,Thu,Fri', slot_duration_minutes || 30]
    );
    res.status(201).json({ success: true, message: 'Doctor added successfully.', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update doctor
const updateDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, specialty, qualification, experience_years, consultation_fee, bio, available_days, slot_duration_minutes } = req.body;

    const [doctor] = await db.execute('SELECT id FROM doctors WHERE id = ? AND clinic_id = ?', [id, req.user.id]);
    if (doctor.length === 0) return res.status(404).json({ success: false, message: 'Doctor not found.' });

    await db.execute(
      'UPDATE doctors SET name=?, specialty=?, qualification=?, experience_years=?, consultation_fee=?, bio=?, available_days=?, slot_duration_minutes=? WHERE id=?',
      [name, specialty, qualification, experience_years, consultation_fee, bio, available_days, slot_duration_minutes, id]
    );
    res.json({ success: true, message: 'Doctor updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Delete doctor
const deleteDoctor = async (req, res) => {
  try {
    const [doctor] = await db.execute('SELECT id FROM doctors WHERE id = ? AND clinic_id = ?', [req.params.id, req.user.id]);
    if (doctor.length === 0) return res.status(404).json({ success: false, message: 'Doctor not found.' });

    await db.execute('UPDATE doctors SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Doctor removed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get available slots for a doctor on a date
const getAvailableSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.params;
    const [slots] = await db.execute(
      'SELECT * FROM time_slots WHERE doctor_id = ? AND slot_date = ? AND is_booked = FALSE AND is_blocked = FALSE ORDER BY start_time',
      [doctorId, date]
    );
    res.json({ success: true, data: slots });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Generate slots for a doctor (clinic action)
const generateSlots = async (req, res) => {
  try {
    const { doctor_id, date, start_time, end_time } = req.body;

    // Verify doctor belongs to clinic
    const [doctor] = await db.execute('SELECT * FROM doctors WHERE id = ? AND clinic_id = ?', [doctor_id, req.user.id]);
    if (doctor.length === 0) return res.status(404).json({ success: false, message: 'Doctor not found.' });

    const duration = doctor[0].slot_duration_minutes;
    const slots = [];
    let current = new Date(`${date}T${start_time}`);
    const end = new Date(`${date}T${end_time}`);

    while (current < end) {
      const slotStart = current.toTimeString().slice(0, 5);
      current = new Date(current.getTime() + duration * 60000);
      const slotEnd = current.toTimeString().slice(0, 5);
      if (current <= end) slots.push([doctor_id, date, slotStart, slotEnd]);
    }

    let inserted = 0;
    for (const slot of slots) {
      try {
        await db.execute('INSERT IGNORE INTO time_slots (doctor_id, slot_date, start_time, end_time) VALUES (?, ?, ?, ?)', slot);
        inserted++;
      } catch (e) { /* skip duplicates */ }
    }
    res.json({ success: true, message: `${inserted} slots generated successfully.` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getDoctorsByClinic, getAllDoctors, getDoctorById, addDoctor, updateDoctor, deleteDoctor, getAvailableSlots, generateSlots };
