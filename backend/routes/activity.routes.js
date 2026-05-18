const { Router } = require('express');
const Joi = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const c = require('../controllers/activity.controller');

const TIPOS = ['call','email','meeting','note'];

const createSchema = Joi.object({
  customer_id:    Joi.string().uuid().allow(null).optional(),
  opportunity_id: Joi.string().uuid().allow(null).optional(),
  tipo:           Joi.string().valid(...TIPOS).required(),
  titulo:         Joi.string().max(255).required(),
  descricao:      Joi.string().allow('', null).optional(),
  data_agendada:  Joi.string().isoDate().allow('', null).optional(),
  status:         Joi.string().valid('pendente','concluido','cancelado').default('pendente'),
  responsavel_id: Joi.number().integer().allow(null).optional(),
});

const updateSchema = Joi.object({
  tipo:           Joi.string().valid(...TIPOS),
  titulo:         Joi.string().max(255),
  descricao:      Joi.string().allow('', null),
  data_agendada:  Joi.string().isoDate().allow('', null),
  data_conclusao: Joi.string().isoDate().allow('', null),
  status:         Joi.string().valid('pendente','concluido','cancelado'),
  responsavel_id: Joi.number().integer().allow(null),
  customer_id:    Joi.string().uuid().allow(null),
  opportunity_id: Joi.string().uuid().allow(null),
}).min(1);

const router = Router();
router.use(authenticate);

router.get('/',                    c.getActivities);
router.get('/:id',                 c.getActivityById);
router.post('/',                   validate(createSchema), c.createActivity);
router.put('/:id',                 validate(updateSchema), c.updateActivity);
router.post('/:id/concluir',       c.concludeActivity);
router.delete('/:id',              authorize(['admin', 'gerente']), c.deleteActivity);

module.exports = router;
