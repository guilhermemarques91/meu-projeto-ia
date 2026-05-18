const OpportunityService = require('../services/opportunity.service');

const getOpportunities = async (req, res) => {
  try {
    const { status, customer_id, responsavel_id } = req.query;
    const filtros = {};
    if (status)         filtros.status = status;
    if (customer_id)    filtros.customer_id = customer_id;
    if (responsavel_id) filtros.responsavel_id = responsavel_id;
    const data = await OpportunityService.listar(filtros);
    res.json({ count: data.length, data });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const getOpportunityById = async (req, res) => {
  try {
    const data = await OpportunityService.buscarPorId(req.params.id);
    res.json(data);
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const createOpportunity = async (req, res) => {
  try {
    const data = await OpportunityService.criar(req.body, req.user.id);
    res.status(201).json({ message: 'Oportunidade criada', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const updateOpportunity = async (req, res) => {
  try {
    const data = await OpportunityService.atualizar(req.params.id, req.body);
    res.json({ message: 'Oportunidade atualizada', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const moveStatus = async (req, res) => {
  try {
    const data = await OpportunityService.moverStatus(req.params.id, req.body.status);
    res.json({ message: 'Status atualizado', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

module.exports = { getOpportunities, getOpportunityById, createOpportunity, updateOpportunity, moveStatus };
