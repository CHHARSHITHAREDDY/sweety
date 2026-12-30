const express = require('express');
const { createReportController } = require('../controllers/reportController');
const { requireAuth } = require('../middleware/auth');

function createReportRoutes(pool) {
  const router = express.Router();
  const controller = createReportController(pool);

  router.use(requireAuth);
  router.get('/', controller.getReports);

  return router;
}

module.exports = { createReportRoutes };
