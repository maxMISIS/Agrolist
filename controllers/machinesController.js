const machinesService = require('../services/machinesService');
const usersService = require('../services/usersService');

function isAdmin(req) {
  const token = req.headers['x-token'];
  const user = usersService.getByToken(token);
  return user && user.role === 'admin';
}

function isImageData(photo) {
  if (!photo) {
    return true;
  }

  return /^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(photo);
}

function getMachines(req, res) {
  res.json(machinesService.getAll());
}

function getMachineById(req, res) {
  const machine = machinesService.getById(req.params.id);

  if (!machine) {
    return res.status(404).json({ message: 'Машина не найдена' });
  }

  res.json(machine);
}

function createMachine(req, res) {
  if (!isAdmin(req)) {
    return res.status(403).json({ message: 'Только администратор может добавлять технику' });
  }

  const name = String(req.body.name || '').trim();
  const type = String(req.body.type || '').trim();
  const status = String(req.body.status || '').trim();
  const description = String(req.body.description || '').trim();
  const photo = String(req.body.photo || '').trim();

  if (!name || !type) {
    return res.status(400).json({ message: 'Заполните название и тип' });
  }

  if (!isImageData(photo)) {
    return res.status(400).json({ message: 'Можно прикрепить только изображение' });
  }

  if (photo.length > 4 * 1024 * 1024) {
    return res.status(400).json({ message: 'Фото слишком большое' });
  }

  const machine = machinesService.create({ name, type, status, description, photo });
  res.status(201).json(machine);
}

function deleteMachine(req, res) {
  if (!isAdmin(req)) {
    return res.status(403).json({ message: 'Только администратор может удалять технику' });
  }

  const result = machinesService.remove(req.params.id);

  if (!result) {
    return res.status(404).json({ message: 'Машина не найдена' });
  }

  res.json({ message: 'Машина удалена' });
}

module.exports = {
  getMachines,
  getMachineById,
  createMachine,
  deleteMachine
};
