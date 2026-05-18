const { Router } = require('express');
const Joi = require('joi');
const AuthController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');
const loginLimiter = require('../middleware/loginLimiter');
const audit = require('../middleware/audit');

const router = Router();

const registerSchema = Joi.object({
  nome: Joi.string().min(2).max(100).required(),
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  senha: Joi.string().min(6).required(),
  perfil: Joi.string().valid('admin', 'gerente', 'operador', 'garcom').default('operador'),
});

const loginSchema = Joi.object({
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  senha: Joi.string().required(),
});

router.post('/register', validate(registerSchema), audit('auth.register', 'user'), AuthController.register);
router.post('/login',    loginLimiter, validate(loginSchema), audit('auth.login', 'user'), AuthController.login);
router.post('/logout',   authMiddleware, audit('auth.logout', 'user'), AuthController.logout);
router.get('/me',        authMiddleware, AuthController.me);
router.post('/refresh-token', AuthController.refresh);

module.exports = router;
