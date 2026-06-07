let machines = [
  {
    id: 1,
    name: 'МТЗ-82',
    type: 'Трактор',
    status: 'Доступна',
    description: 'Простой трактор для сельскохозяйственных работ.',
    photo: ''
  },
  {
    id: 2,
    name: 'Дон-1500',
    type: 'Комбайн',
    status: 'Используется',
    description: 'Зерноуборочный комбайн для уборки урожая.',
    photo: ''
  },
  {
    id: 3,
    name: 'СЗ-3.6',
    type: 'Сеялка',
    status: 'Доступна',
    description: 'Сеялка для посева зерновых культур.',
    photo: ''
  }
];

let nextId = 4;

function getAll() {
  return machines;
}

function getById(id) {
  return machines.find(item => item.id === Number(id)) || null;
}

function create(data) {
  const newMachine = {
    id: nextId++,
    name: data.name,
    type: data.type,
    status: data.status || 'Доступна',
    description: data.description || 'Описание не указано.',
    photo: data.photo || ''
  };

  machines.push(newMachine);
  return newMachine;
}

function remove(id) {
  const exists = machines.some(item => item.id === Number(id));

  if (!exists) {
    return false;
  }

  machines = machines.filter(item => item.id !== Number(id));
  return true;
}

module.exports = {
  getAll,
  getById,
  create,
  remove
};
