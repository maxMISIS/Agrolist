const crypto = require('crypto');

let sessions = {};

function makeHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function checkPassword(password, savedHash) {
  const [salt, hash] = savedHash.split(':');
  const hashBuffer = Buffer.from(hash, 'hex');
  const newHashBuffer = crypto.scryptSync(password, salt, 64);

  return crypto.timingSafeEqual(hashBuffer, newHashBuffer);
}

let users = [
  {
    id: 1,
    name: 'Администратор',
    email: 'admin@mail.ru',
    age: 20,
    role: 'admin',
    passwordHash: makeHash('12345')
  },
  {
    id: 2,
    name: 'Пользователь',
    email: 'user@mail.ru',
    age: 19,
    role: 'user',
    passwordHash: makeHash('12345')
  }
];

let nextId = 3;

function hidePassword(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    age: user.age,
    role: user.role
  };
}

function getAll() {
  return users.map(hidePassword);
}

function getById(id) {
  const user = users.find(item => item.id === Number(id));
  return user ? hidePassword(user) : null;
}

function getRawById(id) {
  return users.find(item => item.id === Number(id));
}

function getByEmail(email) {
  return users.find(item => item.email === email);
}

function create(data) {
  const newUser = {
    id: nextId++,
    name: data.name,
    email: data.email,
    age: data.age ? Number(data.age) : null,
    role: 'user',
    passwordHash: makeHash(data.password || '12345')
  };

  users.push(newUser);
  return hidePassword(newUser);
}

function login(email, password) {
  const user = getByEmail(email);

  if (!user) {
    return null;
  }

  if (!checkPassword(password, user.passwordHash)) {
    return null;
  }

  const token = crypto.randomBytes(16).toString('hex');
  sessions[token] = user.id;

  return {
    ...hidePassword(user),
    token
  };
}

function logout(token) {
  delete sessions[token];
}

function getByToken(token) {
  const userId = sessions[token];

  if (!userId) {
    return null;
  }

  return getRawById(userId) || null;
}

module.exports = {
  getAll,
  getById,
  getByEmail,
  create,
  login,
  logout,
  getByToken
};
