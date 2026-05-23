process.env.JWT_SECRET = 'test-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

jest.mock('../../models/user.model');
jest.mock('../../config/redis', () => ({ set: jest.fn() }));

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const svc = require('../../services/auth.service');
const UserModel = require('../../models/user.model');
const redis = require('../../config/redis');

const mockUser = {
  id: 'user-1',
  nome: 'Admin',
  email: 'admin@erp.com',
  perfil: 'admin',
  senha_hash: bcrypt.hashSync('senha123', 12),
};

beforeEach(() => jest.clearAllMocks());

describe('auth.service - register', () => {
  test('cria usuário novo com senha hasheada', async () => {
    UserModel.findByEmail.mockResolvedValue(null);
    UserModel.create.mockResolvedValue({ id: 'user-2', email: 'novo@erp.com' });

    await svc.register({ nome: 'Novo', email: 'novo@erp.com', senha: 'abc123', perfil: 'operador' });

    const createArg = UserModel.create.mock.calls[0][0];
    expect(createArg.senha_hash).not.toBe('abc123');
    expect(await bcrypt.compare('abc123', createArg.senha_hash)).toBe(true);
  });

  test('rejeita email já cadastrado com 409', async () => {
    UserModel.findByEmail.mockResolvedValue(mockUser);
    await expect(svc.register({ nome: 'X', email: 'admin@erp.com', senha: 'x' }))
      .rejects.toMatchObject({ status: 409, message: 'Email já cadastrado' });
  });
});

describe('auth.service - login', () => {
  test('retorna token, refreshToken e user com credenciais válidas', async () => {
    UserModel.findByEmail.mockResolvedValue(mockUser);
    UserModel.updateLastLogin.mockResolvedValue();

    const result = await svc.login({ email: 'admin@erp.com', senha: 'senha123' });

    expect(result.user).toEqual({
      id: 'user-1', nome: 'Admin', email: 'admin@erp.com', perfil: 'admin',
    });
    expect(jwt.verify(result.token, process.env.JWT_SECRET).id).toBe('user-1');
    expect(jwt.verify(result.refreshToken, process.env.JWT_REFRESH_SECRET).id).toBe('user-1');
    expect(UserModel.updateLastLogin).toHaveBeenCalledWith('user-1');
  });

  test('rejeita email inexistente com 401', async () => {
    UserModel.findByEmail.mockResolvedValue(null);
    await expect(svc.login({ email: 'nao@erp.com', senha: 'x' }))
      .rejects.toMatchObject({ status: 401, message: 'Credenciais inválidas' });
  });

  test('rejeita senha incorreta com 401', async () => {
    UserModel.findByEmail.mockResolvedValue(mockUser);
    await expect(svc.login({ email: 'admin@erp.com', senha: 'senha-errada' }))
      .rejects.toMatchObject({ status: 401 });
  });
});

describe('auth.service - refreshToken', () => {
  test('emite novo token a partir de refresh token válido', async () => {
    const refresh = jwt.sign({ id: 'user-1' }, process.env.JWT_REFRESH_SECRET);
    UserModel.findById.mockResolvedValue(mockUser);

    const result = await svc.refreshToken(refresh);
    expect(jwt.verify(result.token, process.env.JWT_SECRET).id).toBe('user-1');
  });

  test('rejeita refresh token inválido com 401', async () => {
    await expect(svc.refreshToken('token-invalido'))
      .rejects.toMatchObject({ status: 401, message: 'Refresh token inválido' });
  });

  test('rejeita refresh token de usuário inexistente com 404', async () => {
    const refresh = jwt.sign({ id: 'ghost' }, process.env.JWT_REFRESH_SECRET);
    UserModel.findById.mockResolvedValue(null);
    await expect(svc.refreshToken(refresh))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('auth.service - logout', () => {
  test('adiciona token à blacklist no Redis quando ainda válido', async () => {
    const token = jwt.sign({ id: 'user-1' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    redis.set.mockResolvedValue('OK');
    await svc.logout(token);
    expect(redis.set).toHaveBeenCalledWith(`bl:${token}`, '1', expect.objectContaining({ EX: expect.any(Number) }));
  });

  test('não falha quando token não tem exp', async () => {
    const token = jwt.sign({ id: 'user-1' }, process.env.JWT_SECRET, { noTimestamp: true });
    await expect(svc.logout(token)).resolves.toBeUndefined();
    expect(redis.set).not.toHaveBeenCalled();
  });

  test('não propaga erro quando Redis está indisponível', async () => {
    const token = jwt.sign({ id: 'user-1' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    redis.set.mockRejectedValue(new Error('Redis down'));
    await expect(svc.logout(token)).resolves.toBeUndefined();
  });
});
