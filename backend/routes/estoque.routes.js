const { Router } = require('express');
const Joi        = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize  = require('../middleware/authorize');
const validate   = require('../middleware/validate');
const audit      = require('../middleware/audit');
const c          = require('../controllers/estoque.controller');

const ajusteSchema = Joi.object({
  produto_id: Joi.string().uuid().required(),
  quantidade: Joi.number().invalid(0).required(),
  observacao: Joi.string().max(500).allow('', null).optional(),
});

const WRITE_ROLES = ['admin', 'gerente', 'estoque'];

const router = Router();
router.use(authenticate);

router.get('/saldo',          c.getSaldo);
router.get('/movimentacoes',  c.getMovimentacoes);
router.get('/alertas',        c.getAlertas);
router.post('/ajuste',        authorize(WRITE_ROLES), validate(ajusteSchema), audit('estoque.ajuste', 'estoque'), c.ajustarEstoque);

module.exports = router;
