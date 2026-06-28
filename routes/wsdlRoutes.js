const express = require('express');
const router = express.Router();
const { getWSDL, getServiceRegistry } = require('../controllers/wsdlController');

// WSDL for a specific clinic (SOA - Service Description)
router.get('/:clinicId', getWSDL);

// Service Registry (UDDI-like discovery)
router.get('/registry/all', getServiceRegistry);

module.exports = router;
