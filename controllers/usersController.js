const fs = require('fs');
const path = require('path');
const validator = require('validator');
const usersService = require('../services/usersService');

function writeLog(text) {
  const logDir = path.join(__dirname, '../logs');
  const file = path.join(logDir, 'auth.log');

  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir);
  }

  const time = new Date().toLocaleString('ru-RU');
  fs.appendFileSync(file, `${time} | ${text}\n`);
}

function getUsers(req, res) {
  res.json(usersService.getAll());
}

function getUserById(req, res) {
  const user = usersService.getById(req.params.id);

  if (!user) {
    return res.status(404).json({ message: 'Пользователь не найден' });
  }

  res.json(user);
}

function createUser(req, res) {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim();
  const age = String(req.body.age || '').trim();
  const password = String(req.body.password || '').trim();

  if (!name || !email) {
    return res.status(400).json({ message: 'Заполните имя и email' });
  }

  if (!validator.isEmail(email)) {
    return res.status(400).json({ message: 'Неверный email' });
  }

  if (age && !validator.isInt(age, { min: 1, max: 120 })) {
    return res.status(400).json({ message: 'Возраст должен быть числом от 1 до 120' });
  }

  if (usersService.getByEmail(email)) {
    return res.status(400).json({ message: 'Пользователь с таким email уже есть' });
  }

  const user = usersService.create({ name, email, age, password });
  res.status(201).json(user);
}

function login(req, res) {
  const email = String(req.body.email || '').trim();
  const password = String(req.body.password || '').trim();

  if (!email || !password) {
    return res.status(400).json({ message: 'Введите email и пароль' });
  }

  const user = usersService.login(email, password);

  if (!user) {
    writeLog(`FAIL_LOGIN email=${email}`);
    return res.status(401).json({ message: 'Неверный email или пароль' });
  }

  writeLog(`SUCCESS_LOGIN email=${email}`);
  res.json(user);
}


function me(req, res) {
  const token = req.headers['x-token'];
  const user = usersService.getByToken(token);

  if (!user) {
    return res.status(401).json({ message: 'Сессия не найдена' });
  }

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    age: user.age,
    role: user.role
  });
}

function logout(req, res) {
  const token = req.headers['x-token'] || req.body.token;
  const user = usersService.getByToken(token);
  const email = user ? user.email : 'unknown';

  usersService.logout(token);
  writeLog(`LOGOUT email=${email}`);
  res.json({ message: 'Выход выполнен' });
}

module.exports = {
  getUsers,
  getUserById,
  createUser,
  login,
  logout,
  me
};
