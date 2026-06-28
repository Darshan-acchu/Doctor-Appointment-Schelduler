const express = require('express');
const router = express.Router();
const { bookAppointment, getPatientAppointments, cancelAppointment, getAppointmentByUUID, getPatientDashboard } = require('../controllers/appointmentController');
const { patientAuth } = require('../middleware/auth');

router.post('/book', patientAuth, bookAppointment);
router.get('/my', patientAuth, getPatientAppointments);
router.get('/dashboard', patientAuth, getPatientDashboard);
router.delete('/cancel/:id', patientAuth, cancelAppointment);
router.get('/ref/:uuid', getAppointmentByUUID);

module.exports = router;
