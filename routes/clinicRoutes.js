const express = require('express');
const router = express.Router();
const { getAllClinics, getClinicById, getClinicProfile, getClinicDashboard, getClinicAppointments, updateAppointmentStatus } = require('../controllers/clinicController');
const { clinicAuth } = require('../middleware/auth');

router.get('/', getAllClinics);
router.get('/profile', clinicAuth, getClinicProfile);
router.get('/dashboard', clinicAuth, getClinicDashboard);
router.get('/appointments', clinicAuth, getClinicAppointments);
router.put('/appointments/:id/status', clinicAuth, updateAppointmentStatus);
router.get('/:id', getClinicById);

module.exports = router;
