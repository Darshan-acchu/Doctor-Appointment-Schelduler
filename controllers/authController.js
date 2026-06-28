require('dotenv').config();

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// ---- PATIENT AUTH ----
const registerPatient = async (req, res) => {
  try {
    const { name, email, password, phone, date_of_birth, gender, address, blood_group } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });

    const [existing] = await db.execute('SELECT id FROM patients WHERE email = ?', [email]);
    if (existing.length > 0)
      return res.status(409).json({ success: false, message: 'Email already registered.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      'INSERT INTO patients (name, email, password, phone, date_of_birth, gender, address, blood_group) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, phone || null, date_of_birth || null, gender || null, address || null, blood_group || null]
    );

    const token = jwt.sign(
      { id: result.insertId, email, role: 'patient' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'Patient registered successfully.',
      token,
      user: { id: result.insertId, name, email, role: 'patient' }
    });
  } catch (err) {
    console.error('REGISTER PATIENT ERROR:', err);
    res.status(500).json({ success: false, message: 'Registration failed.', error: err.message });
  }
};

const loginPatient = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required.' });

    console.log('Patient found: searching...');
    const [rows] = await db.execute('SELECT * FROM patients WHERE email = ?', [email]);
    console.log('Patient found:', rows.length, 'rows');

    if (rows.length === 0)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const patient = rows[0];
    console.log('Comparing password...');
    const isMatch = await bcrypt.compare(password, patient.password);
    console.log('Password match:', isMatch);

    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = jwt.sign(
      { id: patient.id, email: patient.email, role: 'patient' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: { id: patient.id, name: patient.name, email: patient.email, role: 'patient' }
    });

  } catch (err) {
    console.error('LOGIN ERROR:', err);
    res.status(500).json({ success: false, message: 'Login failed.', error: err.message });
  }
};

// ---- CLINIC AUTH ----
const registerClinic = async (req, res) => {
  try {
    const { name, email, password, address, phone, specialty, description } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });

    const [existing] = await db.execute('SELECT id FROM clinics WHERE email = ?', [email]);
    if (existing.length > 0)
      return res.status(409).json({ success: false, message: 'Email already registered.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      'INSERT INTO clinics (name, email, password, address, phone, specialty, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, address || null, phone || null, specialty || null, description || null]
    );

    const wsdlEndpoint = `http://localhost:5000/api/wsdl/${result.insertId}`;
    await db.execute('UPDATE clinics SET wsdl_endpoint = ? WHERE id = ?', [wsdlEndpoint, result.insertId]);

    await db.execute(
      'INSERT INTO service_registry (clinic_id, service_name, service_type, wsdl_url, endpoint_url, description) VALUES (?, ?, ?, ?, ?, ?)',
      [result.insertId, `${name} Appointment Booking Service`, 'AppointmentBooking', wsdlEndpoint, 'http://localhost:5000/api/appointments', `Book appointments at ${name}`]
    );

    const token = jwt.sign(
      { id: result.insertId, email, role: 'clinic' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'Clinic registered successfully.',
      token,
      user: { id: result.insertId, name, email, role: 'clinic' }
    });
  } catch (err) {
    console.error('REGISTER CLINIC ERROR:', err);
    res.status(500).json({ success: false, message: 'Registration failed.', error: err.message });
  }
};

const loginClinic = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required.' });

    console.log('Clinic found: searching...');
    const [rows] = await db.execute('SELECT * FROM clinics WHERE email = ?', [email]);
    console.log('Clinic found:', rows.length, 'rows');

    if (rows.length === 0)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const clinic = rows[0];
    console.log('Comparing password...');
    const isMatch = await bcrypt.compare(password, clinic.password);
    console.log('Password match:', isMatch);

    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });

    const token = jwt.sign(
      { id: clinic.id, email: clinic.email, role: 'clinic' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: { id: clinic.id, name: clinic.name, email: clinic.email, role: 'clinic' }
    });

  } catch (err) {
    console.error('LOGIN ERROR:', err);
    res.status(500).json({ success: false, message: 'Login failed.', error: err.message });
  }
};

module.exports = { registerPatient, loginPatient, registerClinic, loginClinic };