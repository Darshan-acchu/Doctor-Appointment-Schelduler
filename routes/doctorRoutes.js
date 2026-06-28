const express = require('express');
const router = express.Router();
const { getDoctorsByClinic, getAllDoctors, getDoctorById, addDoctor, updateDoctor, deleteDoctor, getAvailableSlots, generateSlots } = require('../controllers/doctorController');
const { clinicAuth } = require('../middleware/auth');

router.get('/', getAllDoctors);
router.get('/clinic/:clinicId', getDoctorsByClinic);
router.get('/:id', getDoctorById);
router.get('/:doctorId/slots/:date', getAvailableSlots);
router.post('/', clinicAuth, addDoctor);
router.put('/:id', clinicAuth, updateDoctor);
router.delete('/:id', clinicAuth, deleteDoctor);
router.post('/slots/generate', clinicAuth, generateSlots);

module.exports = router;
