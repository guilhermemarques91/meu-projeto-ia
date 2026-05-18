const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/user.model');
const redis = require('../config/redis');

const AuthService = {
  async register({ nome, email, senha, perfil }) {
    const existing = await UserModel.findByEmail(email);
    if (existing) throw Object.assign(new Error('Email já cadastrado'), { status: 409 });

    const senha_hash = await bcrypt.hash(senha, 12);
    const user = await UserModel.create({ nome, email, senha_hash, perfil });
    return user;
  },

  async login({ email, senha }) {
    const user = await UserModel.findByEmail(email);
    if (!user) throw Object.assign(new Error('Credenciais inválidas'), { status: 401 });

    const match = await bcrypt.compare(senha, user.senha_hash);
    if (!match) throw Object.assign(new Error('Credenciais inválidas'), { status: 401 });

    await UserModel.updateLastLogin(user.id);

    const token = jwt.sign(
      { id: user.id, email: user.email, perfil: user.perfil },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    return {
      token,
      refreshToken,
      user: { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil },
    };
  },

  async refreshToken(refreshToken) {
    let payload;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
    } catch {
      throw Object.assign(new Error('Refresh token inválido'), { status: 401 });
    }

    const user = await UserModel.findById(payload.id);
    if (!user) throw Object.assign(new Error('Usuário não encontrado'), { status: 404 });

    const token = jwt.sign(
      { id: user.id, email: user.email, perfil: user.perfil },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return { token };
  },

  async logout(token) {
    const payload = jwt.decode(token);
    if (!payload?.exp) return;
    const ttl = payload.exp - Math.floor(Date.now() / 1000);
    if (ttl > 0) {
      try {
        await redis.set(`bl:${token}`, '1', { EX: ttl });
      } catch { /* Redis indisponível — logout sem blacklist */ }
    }
  },
};

module.exports = AuthService;
