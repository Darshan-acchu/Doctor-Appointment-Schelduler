require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

console.log('JWT_SECRET loaded:', process.env.JWT_SECRET ? 'YES ✅' : 'NO ❌');

// ============ MIDDLEWARE ============
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// ============ API ROUTES ============
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/clinics', require('./routes/clinicRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/wsdl', require('./routes/wsdlRoutes'));

// ============ SERVICE INFO ============
app.get('/api', (req, res) => {
  res.json({
    name: 'Doctor Appointment Scheduler - SOA System',
    version: '1.0.0',
    description: 'Service-Oriented Architecture based appointment booking system',
    endpoints: {
      auth: '/api/auth',
      clinics: '/api/clinics',
      doctors: '/api/doctors',
      appointments: '/api/appointments',
      wsdl: '/api/wsdl/:clinicId',
      serviceRegistry: '/api/wsdl/registry/all'
    },
    soaComponents: {
      serviceProvider: 'Clinics publish WSDL at /api/wsdl/:clinicId',
      serviceRegistry: 'UDDI-like registry at /api/wsdl/registry/all',
      serviceConsumer: 'Patients/clients consume services via REST API'
    }
  });
});

// Catch-all to serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/pages/index.html'));
});

// ============ START SERVER ============
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📋 API Info: http://localhost:${PORT}/api`);
  console.log(`🔧 WSDL Example: http://localhost:${PORT}/api/wsdl/1`);
  console.log(`📚 Service Registry: http://localhost:${PORT}/api/wsdl/registry/all`);
});

module.exports = app;
