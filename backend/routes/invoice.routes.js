const { Router } = require('express');
const Joi        = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize  = require('../middleware/authorize');
const validate   = require('../middleware/validate');
const audit      = require('../middleware/audit');
const c          = require('../controllers/invoice.controller');

const previewSchema = Joi.object({
  xmlContent: Joi.string().min(50).required(),
});

const importSchema = Joi.object({
  xmlContent:      Joi.string().min(50).required(),
  purchaseOrderId: Joi.string().uuid().allow('', null).optional(),
});

const WRITE_ROLES   = ['admin', 'gerente', 'estoque'];
const MANAGER_ROLES = ['admin', 'gerente'];

const router = Router();
router.use(authenticate);

router.post('/preview',             authorize(WRITE_ROLES),   validate(previewSchema), c.previewXml);
router.post('/import',              authorize(WRITE_ROLES),   validate(importSchema),  audit('nfe.import', 'invoice'), c.importarNfe);
router.get('/',                     c.getInvoices);
router.get('/:id',                  c.getInvoiceById);
router.post('/:id/confirm',         authorize(WRITE_ROLES),   audit('nfe.confirm', 'invoice'), c.confirmarNfe);
router.post('/:id/cancel',          authorize(MANAGER_ROLES), audit('nfe.cancel',  'invoice'), c.cancelarNfe);

module.exports = router;
