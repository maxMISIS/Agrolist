const express = require('express');
const path = require('path');

const usersController = require('./controllers/usersController');
const machinesController = require('./controllers/machinesController');

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '5mb' }));

app.post('/login', usersController.login);
app.post('/logout', usersController.logout);
app.get('/me', usersController.me);

app.get('/users', usersController.getUsers);
app.get('/users/:id', usersController.getUserById);
app.post('/users', usersController.createUser);

app.get('/machines', machinesController.getMachines);
app.get('/machines/:id', machinesController.getMachineById);
app.post('/machines', machinesController.createMachine);
app.delete('/machines/:id', machinesController.deleteMachine);

app.use(express.static(path.join(__dirname, 'front')));

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
