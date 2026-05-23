const { Router } = require('express');
const authRoutes            = require('./auth.routes');
const purchaseOrderRoutes   = require('./purchaseOrder.routes');
const purchaseReceiptRoutes = require('./purchaseReceipt.routes');
const supplierRoutes        = require('./supplier.routes');
const invoiceRoutes         = require('./invoice.routes');
const productRoutes         = require('./product.routes');
const estoqueRoutes         = require('./estoque.routes');
const aiRoutes              = require('./ai.routes');
const customerRoutes        = require('./customer.routes');
const opportunityRoutes     = require('./opportunity.routes');
const activityRoutes        = require('./activity.routes');

const router = Router();

router.use('/auth',              authRoutes);
router.use('/purchase-orders',   purchaseOrderRoutes);
router.use('/purchase-receipts', purchaseReceiptRoutes);
router.use('/suppliers',         supplierRoutes);
router.use('/invoices',          invoiceRoutes);
router.use('/products',          productRoutes);
router.use('/estoque',           estoqueRoutes);
router.use('/ai',                aiRoutes);

// CRM
router.use('/customers',     customerRoutes);
router.use('/opportunities', opportunityRoutes);
router.use('/activities',    activityRoutes);

module.exports = router;
