const { Router } = require('express');
const Joi = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const audit = require('../middleware/audit');
const c = require('../controllers/purchaseOrderController');

const ORDER_METHODS = ['email','whatsapp','phone','seller_visit','supplier_website','marketplace','other'];

const createSchema = Joi.object({
  supplierId:   Joi.string().uuid().required(),
  paymentTerms: Joi.string().max(100).allow('', null).optional(),
  notes:        Joi.string().max(1000).allow('', null).optional(),
  orderMethod:  Joi.string().valid(...ORDER_METHODS).allow('', null).optional(),
  items:        Joi.array().items(
    Joi.object({
      productId:   Joi.string().uuid().allow('', null).optional(),
      description: Joi.string().max(255).required(),
      quantity:    Joi.number().positive().required(),
      unitPrice:   Joi.number().min(0).required(),
    })
  ).min(1).optional(),
});

const updateSchema = Joi.object({
  notes:        Joi.string().max(1000).allow('', null),
  shippingCost: Joi.number().min(0),
  orderMethod:  Joi.string().valid(...ORDER_METHODS).allow('', null),
}).min(1);

const itemSchema = Joi.object({
  productId:   Joi.string().uuid().allow('', null).optional(),
  description: Joi.string().max(255).required(),
  quantity:    Joi.number().positive().required(),
  unitPrice:   Joi.number().min(0).required(),
});

const WRITE_ROLES = ['admin', 'gerente', 'estoque'];
const MANAGER_ROLES = ['admin', 'gerente'];

const router = Router();
router.use(authenticate);

router.post('/',                    authorize(WRITE_ROLES),   validate(createSchema), audit('po.create', 'purchase_order'), c.createPurchaseOrder);
router.get('/',                     c.getPurchaseOrders);
router.get('/:id',                  c.getPurchaseOrderById);
router.put('/:id',                  authorize(WRITE_ROLES),   validate(updateSchema), audit('po.update', 'purchase_order'), c.updatePurchaseOrder);
router.post('/:id/items',           authorize(WRITE_ROLES),   validate(itemSchema),   audit('po.add_item', 'purchase_order'), c.addItem);
router.delete('/:id/items/:itemId', authorize(WRITE_ROLES),   audit('po.remove_item', 'purchase_order'), c.removeItem);
router.post('/:id/send',            authorize(MANAGER_ROLES), audit('po.send', 'purchase_order'), c.sendPurchaseOrder);
router.post('/:id/confirm',         authorize(MANAGER_ROLES), audit('po.confirm', 'purchase_order'), c.confirmPurchaseOrder);
router.post('/:id/receive',         authorize(WRITE_ROLES),   audit('po.receive', 'purchase_order'), c.receivePurchaseOrder);
router.post('/:id/cancel',          authorize(MANAGER_ROLES), audit('po.cancel', 'purchase_order'), c.cancelPurchaseOrder);

module.exports = router;
