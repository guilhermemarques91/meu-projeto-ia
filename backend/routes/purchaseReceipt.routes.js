const { Router } = require('express');
const Joi = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const audit = require('../middleware/audit');
const c = require('../controllers/purchaseReceiptController');

const createSchema = Joi.object({
  purchase_order_id: Joi.string().uuid().required(),
  received_at:       Joi.date().iso().optional(),
  notes:             Joi.string().max(1000).allow('', null).optional(),
  items: Joi.array().items(
    Joi.object({
      purchase_order_item_id: Joi.string().uuid().required(),
      received_quantity:      Joi.number().positive().required(),
    })
  ).min(1).required(),
});

const router = Router();
router.use(authenticate);

router.post('/',        authorize(['admin','gerente','estoque']), validate(createSchema), audit('receipt.create', 'purchase_receipt'), c.createReceipt);
router.get('/',         c.getReceipts);
router.get('/po/:poId', c.getReceiptsByPO);

module.exports = router;
