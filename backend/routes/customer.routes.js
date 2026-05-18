const { Router } = require('express');
const Joi = require('joi');
const { authenticate } = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const cc = require('../controllers/customer.controller');
const contact = require('../controllers/contact.controller');

const PAPEIS = ['cliente', 'fornecedor', 'ambos'];

const str  = (max) => Joi.string().max(max).allow('', null).optional();
const strR = (max) => Joi.string().max(max).required();

const fiscalFields = {
  nome:              strR(150),
  nome_fantasia:     str(150),
  tipo:              Joi.string().valid('pf', 'pj').default('pj'),
  papel:             Joi.string().valid(...PAPEIS).default('cliente'),
  cpf_cnpj:         str(18),
  ie:                str(20),
  ie_st:             str(20),
  im:                str(20),
  suframa:           str(20),
  // string aceita "1"/"2"/"3" e número — convert:true do middleware converte para number
  regime_tributario: Joi.number().integer().min(1).max(3).default(3),
  cnae:              str(10),
  cnae_descricao:    str(255),
  natureza_juridica: str(100),
  // email da Receita Federal pode vir em maiúsculas ou formatos não convencionais
  email:             Joi.string().max(150).allow('', null).optional(),
  telefone:          str(20),
  celular:           str(20),
  website:           str(150),
  cep:               str(9),
  logradouro:        str(150),
  numero:            str(20),
  complemento:       str(60),
  bairro:            str(80),
  cidade:            str(80),
  estado:            str(2),
  codigo_ibge:       str(10),
  segmento:          str(80),
  observacoes:       Joi.string().allow('', null).optional(),
};

const createSchema = Joi.object(fiscalFields);

const updateSchema = Joi.object({
  nome:              str(150),
  nome_fantasia:     str(150),
  tipo:              Joi.string().valid('pf', 'pj'),
  papel:             Joi.string().valid(...PAPEIS),
  cpf_cnpj:         str(18),
  ie:                str(20),
  ie_st:             str(20),
  im:                str(20),
  suframa:           str(20),
  regime_tributario: Joi.number().integer().min(1).max(3),
  cnae:              str(10),
  cnae_descricao:    str(255),
  natureza_juridica: str(100),
  email:             Joi.string().max(150).allow('', null).optional(),
  telefone:          str(20),
  celular:           str(20),
  website:           str(150),
  cep:               str(9),
  logradouro:        str(150),
  numero:            str(20),
  complemento:       str(60),
  bairro:            str(80),
  cidade:            str(80),
  estado:            str(2),
  codigo_ibge:       str(10),
  segmento:          str(80),
  observacoes:       Joi.string().allow('', null).optional(),
  ativo:             Joi.boolean(),
}).min(1);

const contactSchema = Joi.object({
  nome:      Joi.string().max(150).required(),
  email:     Joi.string().email().allow('', null).optional(),
  telefone:  Joi.string().max(20).allow('', null).optional(),
  cargo:     Joi.string().max(100).allow('', null).optional(),
  principal: Joi.boolean().optional(),
});

const WRITE_ROLES = ['admin', 'gerente'];

const router = Router();
router.use(authenticate);

router.get('/',     cc.getCustomers);
router.get('/:id',  cc.getCustomerById);
router.post('/',    authorize(WRITE_ROLES), validate(createSchema),  cc.createCustomer);
router.put('/:id',  authorize(WRITE_ROLES), validate(updateSchema),  cc.updateCustomer);

// Contacts nested under customer
router.get('/:customerId/contacts',  contact.getContacts);
router.post('/:customerId/contacts', authorize(WRITE_ROLES), validate(contactSchema), contact.createContact);
router.put('/contacts/:id',          authorize(WRITE_ROLES), contact.updateContact);
router.delete('/contacts/:id',       authorize(['admin']), contact.deleteContact);

module.exports = router;
