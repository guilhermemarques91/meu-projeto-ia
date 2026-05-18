const { Router } = require('express');
const Joi        = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize  = require('../middleware/authorize');
const validate   = require('../middleware/validate');
const c          = require('../controllers/product.controller');

const createSchema = Joi.object({
  name:       Joi.string().max(255).required(),
  code:       Joi.string().max(50).allow('', null).optional(),
  ean:        Joi.string().max(14).allow('', null).optional(),
  ncm:        Joi.string().max(8).allow('', null).optional(),
  unit:       Joi.string().max(10).default('UN'),
  unitPrice:  Joi.number().min(0).default(0),
  supplierId: Joi.string().uuid().allow('', null).optional(),
});

const updateSchema = Joi.object({
  name:       Joi.string().max(255),
  code:       Joi.string().max(50).allow('', null),
  ean:        Joi.string().max(14).allow('', null),
  ncm:        Joi.string().max(8).allow('', null),
  unit:       Joi.string().max(10),
  unitPrice:  Joi.number().min(0),
  supplierId: Joi.string().uuid().allow('', null),
  ativo:      Joi.boolean(),
}).min(1);

const WRITE_ROLES = ['admin', 'gerente', 'estoque'];

const router = Router();
router.use(authenticate);

router.get('/',     c.getProducts);
router.get('/:id',  c.getProductById);
router.post('/',    authorize(WRITE_ROLES), validate(createSchema), c.createProduct);
router.put('/:id',  authorize(WRITE_ROLES), validate(updateSchema), c.updateProduct);

module.exports = router;
