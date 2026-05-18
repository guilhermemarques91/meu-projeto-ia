const AuthService = require('../services/auth.service');

const AuthController = {
  async register(req, res) {
    try {
      const user = await AuthService.register(req.body);
      res.status(201).json({ message: 'Usuário criado com sucesso', user });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  },

  async login(req, res) {
    try {
      const result = await AuthService.login(req.body);
      res.status(200).json(result);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  },

  async logout(req, res) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (token) await AuthService.logout(token);
      res.status(200).json({ message: 'Logout realizado com sucesso' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  async me(req, res) {
    res.status(200).json({ user: req.user });
  },

  async refresh(req, res) {
    try {
      const { refreshToken } = req.body;
      const result = await AuthService.refreshToken(refreshToken);
      res.status(200).json(result);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  },
};

module.exports = AuthController;
