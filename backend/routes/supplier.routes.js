const { Router } = require('express');
const Joi = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const c = require('../controllers/supplier.controller');

const createSchema = Joi.object({
  nome:     Joi.string().max(150).required(),
  cnpj:     Joi.string().max(18).allow('', null).optional(),
  email:    Joi.string().email().allow('', null).optional(),
  telefone: Joi.string().max(20).allow('', null).optional(),
  endereco: Joi.string().allow('', null).optional(),
});

const updateSchema = Joi.object({
  nome:     Joi.string().max(150),
  cnpj:     Joi.string().max(18).allow('', null),
  email:    Joi.string().email().allow('', null),
  telefone: Joi.string().max(20).allow('', null),
  endereco: Joi.string().allow('', null),
  ativo:    Joi.boolean(),
}).min(1);

const WRITE_ROLES = ['admin', 'gerente'];

const router = Router();
router.use(authenticate);

router.get('/',     c.getSuppliers);
router.get('/:id',  c.getSupplierById);
router.post('/',    authorize(WRITE_ROLES), validate(createSchema),  c.createSupplier);
router.put('/:id',  authorize(WRITE_ROLES), validate(updateSchema),  c.updateSupplier);

module.exports = router;
