const express = require('express');
const { createReadingController } = require('../controllers/readingController');
const { requireAuth } = require('../middleware/auth');

function createReadingRoutes(pool) {
  const router = express.Router();
  const controller = createReadingController(pool);

  router.use(requireAuth);
  router.get('/', controller.listReadings);
  router.get('/:id', controller.getReadingById);
  router.post('/', controller.createReading);
  router.put('/:id', controller.updateReading);
  router.delete('/:id', controller.deleteReading);

  return router;
}

module.exports = { createReadingRoutes };
