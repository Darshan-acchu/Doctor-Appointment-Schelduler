const express = require('express');
const router = express.Router();
const { registerPatient, loginPatient, registerClinic, loginClinic } = require('../controllers/authController');

router.post('/patient/register', registerPatient);
router.post('/patient/login', loginPatient);
router.post('/clinic/register', registerClinic);
router.post('/clinic/login', loginClinic);

module.exports = router;
