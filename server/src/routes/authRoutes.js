const express = require('express');
const { createAuthController } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

function createAuthRoutes(pool) {
  const router = express.Router();
  const controller = createAuthController(pool);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.get('/me', requireAuth, controller.me);

  return router;
}

module.exports = { createAuthRoutes };
