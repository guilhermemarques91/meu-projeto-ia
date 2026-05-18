const ActivityService = require('../services/activity.service');

const getActivities = async (req, res) => {
  try {
    const { customer_id, opportunity_id, status, responsavel_id } = req.query;
    const filtros = {};
    if (customer_id)    filtros.customer_id = customer_id;
    if (opportunity_id) filtros.opportunity_id = opportunity_id;
    if (status)         filtros.status = status;
    if (responsavel_id) filtros.responsavel_id = responsavel_id;
    const data = await ActivityService.listar(filtros);
    res.json({ count: data.length, data });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

const getActivityById = async (req, res) => {
  try {
    const data = await ActivityService.buscarPorId(req.params.id);
    res.json(data);
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const createActivity = async (req, res) => {
  try {
    const data = await ActivityService.criar(req.body, req.user.id);
    res.status(201).json({ message: 'Atividade criada', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const updateActivity = async (req, res) => {
  try {
    const data = await ActivityService.atualizar(req.params.id, req.body);
    res.json({ message: 'Atividade atualizada', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const concludeActivity = async (req, res) => {
  try {
    const data = await ActivityService.concluir(req.params.id);
    res.json({ message: 'Atividade concluída', data });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

const deleteActivity = async (req, res) => {
  try {
    await ActivityService.deletar(req.params.id);
    res.json({ message: 'Atividade removida' });
  } catch (err) { res.status(err.status || 500).json({ error: err.message }); }
};

module.exports = { getActivities, getActivityById, createActivity, updateActivity, concludeActivity, deleteActivity };
