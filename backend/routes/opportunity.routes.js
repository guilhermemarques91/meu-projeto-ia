const { Router } = require('express');
const Joi = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const c = require('../controllers/opportunity.controller');

const STATUS_VALUES = ['prospeccao','negociacao','proposta','fechado_ganho','fechado_perdido','cancelado'];

const createSchema = Joi.object({
  customer_id:    Joi.string().uuid().required(),
  titulo:         Joi.string().max(255).required(),
  descricao:      Joi.string().allow('', null).optional(),
  valor:          Joi.number().min(0).default(0),
  probabilidade:  Joi.number().integer().min(0).max(100).default(50),
  status:         Joi.string().valid(...STATUS_VALUES).default('prospeccao'),
  data_prevista:  Joi.string().isoDate().allow('', null).optional(),
  responsavel_id: Joi.number().integer().allow(null).optional(),
});

const updateSchema = Joi.object({
  customer_id:    Joi.string().uuid(),
  titulo:         Joi.string().max(255),
  descricao:      Joi.string().allow('', null),
  valor:          Joi.number().min(0),
  probabilidade:  Joi.number().integer().min(0).max(100),
  status:         Joi.string().valid(...STATUS_VALUES),
  data_prevista:  Joi.string().isoDate().allow('', null),
  responsavel_id: Joi.number().integer().allow(null),
}).min(1);

const moveStatusSchema = Joi.object({
  status: Joi.string().valid(...STATUS_VALUES).required(),
});

const WRITE_ROLES = ['admin', 'gerente'];

const router = Router();
router.use(authenticate);

router.get('/',              c.getOpportunities);
router.get('/:id',           c.getOpportunityById);
router.post('/',             authorize(WRITE_ROLES), validate(createSchema),     c.createOpportunity);
router.put('/:id',           authorize(WRITE_ROLES), validate(updateSchema),     c.updateOpportunity);
router.post('/:id/status',   authorize(WRITE_ROLES), validate(moveStatusSchema), c.moveStatus);

module.exports = router;
