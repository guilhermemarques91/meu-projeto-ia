const OpportunityModel = require('../models/opportunity.model');

const VALID_TRANSITIONS = {
  prospeccao:       ['negociacao', 'cancelado'],
  negociacao:       ['proposta', 'fechado_perdido', 'cancelado'],
  proposta:         ['fechado_ganho', 'fechado_perdido', 'cancelado'],
  fechado_ganho:    [],
  fechado_perdido:  [],
  cancelado:        [],
};

const OpportunityService = {
  async listar(filtros) {
    return OpportunityModel.findAll(filtros);
  },

  async buscarPorId(id) {
    const opp = await OpportunityModel.findById(id);
    if (!opp) { const e = new Error('Oportunidade não encontrada'); e.status = 404; throw e; }
    return opp;
  },

  async criar(dados, userId) {
    if (!dados.titulo)       { const e = new Error('Título é obrigatório'); e.status = 400; throw e; }
    if (!dados.customer_id)  { const e = new Error('Cliente é obrigatório'); e.status = 400; throw e; }
    return OpportunityModel.create({ ...dados, criado_por: userId });
  },

  async atualizar(id, dados) {
    const opp = await this.buscarPorId(id);

    if (dados.status && dados.status !== opp.status) {
      const permitidos = VALID_TRANSITIONS[opp.status] || [];
      if (!permitidos.includes(dados.status)) {
        const e = new Error(`Transição inválida: ${opp.status} → ${dados.status}`);
        e.status = 422;
        throw e;
      }
    }

    return OpportunityModel.update(id, dados);
  },

  async moverStatus(id, novoStatus) {
    return this.atualizar(id, { status: novoStatus });
  },
};

module.exports = OpportunityService;
