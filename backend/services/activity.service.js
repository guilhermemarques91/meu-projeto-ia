const ActivityModel = require('../models/activity.model');

const ActivityService = {
  async listar(filtros) {
    return ActivityModel.findAll(filtros);
  },

  async buscarPorId(id) {
    const act = await ActivityModel.findById(id);
    if (!act) { const e = new Error('Atividade não encontrada'); e.status = 404; throw e; }
    return act;
  },

  async criar(dados, userId) {
    if (!dados.titulo) { const e = new Error('Título é obrigatório'); e.status = 400; throw e; }
    if (!dados.tipo)   { const e = new Error('Tipo é obrigatório'); e.status = 400; throw e; }
    return ActivityModel.create({ ...dados, responsavel_id: dados.responsavel_id || userId });
  },

  async atualizar(id, dados) {
    await this.buscarPorId(id);
    if (dados.status === 'concluido' && !dados.data_conclusao) {
      dados.data_conclusao = new Date().toISOString();
    }
    return ActivityModel.update(id, dados);
  },

  async concluir(id) {
    return this.atualizar(id, { status: 'concluido', data_conclusao: new Date().toISOString() });
  },

  async deletar(id) {
    const deleted = await ActivityModel.delete(id);
    if (!deleted) { const e = new Error('Atividade não encontrada'); e.status = 404; throw e; }
  },
};

module.exports = ActivityService;
