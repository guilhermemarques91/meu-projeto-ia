const { Router } = require('express');
const auth       = require('../middleware/auth');
const { chat, status } = require('../controllers/ai.controller');

const router = Router();

router.get('/status', auth, status);
router.post('/chat',  auth, chat);

module.exports = router;
