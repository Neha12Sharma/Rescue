const express = require('express');
const {
  getProfile,
  updateProfile,
  getCapacity,
  updateCapacity,
  getDashboard,
  listHospitalsDirectory,
  createTransferRequest,
  getTransfers,
  getTransferById,
  respondToTransfer,
  updateTransferStatus,
  getArrivalHistory,
} = require('../controllers/hospitalController');

const router = express.Router();

router.get('/directory', listHospitalsDirectory);
router.post('/transfers', createTransferRequest);
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);
router.get('/dashboard', getDashboard);
router.get('/capacity', getCapacity);
router.patch('/capacity', updateCapacity);
router.get('/transfers', getTransfers);
router.get('/transfers/:id', getTransferById);
router.patch('/transfers/:id/respond', respondToTransfer);
router.patch('/transfers/:id/status', updateTransferStatus);
router.get('/arrival-history', getArrivalHistory);

module.exports = router;
