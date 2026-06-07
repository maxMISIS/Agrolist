let currentUser = null;
let machines = [];

try {
    currentUser = JSON.parse(localStorage.getItem('currentUser'));
} catch (error) {
    currentUser = null;
}

document.addEventListener('DOMContentLoaded', async () => {
    await checkCurrentUser();
    showCurrentUser();
    updateAccess();
    initLoginPage();
    initCatalogPage();
    initMachinePage();
    initUsersPage();
    initAdminPage();
});

function getRole() {
    return currentUser ? currentUser.role : 'guest';
}

function getToken() {
    return currentUser ? currentUser.token : '';
}

function saveCurrentUser(user) {
    currentUser = user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
}

function removeCurrentUser() {
    currentUser = null;
    localStorage.removeItem('currentUser');
}

function showMessage(text) {
    const message = document.querySelector('#message');

    if (message) {
        message.textContent = text;
    }
}

async function checkCurrentUser() {
    if (!currentUser || !currentUser.token) {
        return;
    }

    try {
        const response = await fetch('/me', {
            headers: { 'x-token': currentUser.token }
        });

        if (!response.ok) {
            removeCurrentUser();
            return;
        }

        const user = await response.json();
        saveCurrentUser({
            ...user,
            token: currentUser.token
        });
    } catch (error) {
        removeCurrentUser();
    }
}

function showCurrentUser() {
    const block = document.querySelector('#currentUser');

    if (!block) {
        return;
    }

    if (currentUser) {
        block.textContent = 'Вы вошли как: ' + currentUser.name + ' (' + currentUser.role + ')';
    } else {
        block.textContent = 'Вы не вошли';
    }
}

function updateAccess() {
    document.querySelectorAll('.admin-only').forEach(block => {
        block.style.display = getRole() === 'admin' ? 'block' : 'none';
    });

    document.querySelectorAll('.not-admin').forEach(block => {
        block.style.display = getRole() === 'admin' ? 'none' : 'block';
    });
}

function safe(text) {
    return String(text).replace(/[&<>\"]/g, symbol => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    }[symbol]));
}

function photoHtml(machine) {
    if (!machine.photo) {
        return 'Фото: нет<br>';
    }

    return `<img class="machine-photo" src="${safe(machine.photo)}" alt="Фото техники"><br>`;
}

function readPhotoFile(input) {
    if (!input || !input.files || !input.files[0]) {
        return Promise.resolve('');
    }

    const file = input.files[0];

    if (!file.type.startsWith('image/')) {
        return Promise.reject(new Error('Можно прикрепить только изображение'));
    }

    if (file.size > 2 * 1024 * 1024) {
        return Promise.reject(new Error('Фото слишком большое. Выберите файл до 2 МБ'));
    }

    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Не удалось прочитать фото'));
        reader.readAsDataURL(file);
    });
}

function initLoginPage() {
    const loginForm = document.querySelector('#loginForm');
    const logoutBtn = document.querySelector('#logoutBtn');

    if (loginForm) {
        loginForm.addEventListener('submit', async event => {
            event.preventDefault();

            const data = {
                email: document.querySelector('#loginEmail').value,
                password: document.querySelector('#loginPassword').value
            };

            const response = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const answer = await response.json();

            if (!response.ok) {
                showMessage(answer.message);
                return;
            }

            saveCurrentUser(answer);
            loginForm.reset();
            showCurrentUser();
            updateAccess();
            showMessage('Вход выполнен');
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await fetch('/logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-token': getToken()
                },
                body: JSON.stringify({ token: getToken() })
            });

            removeCurrentUser();
            showCurrentUser();
            updateAccess();
            showMessage('Вы вышли');
        });
    }
}

function initCatalogPage() {
    const machinesList = document.querySelector('#machinesList');
    const typeFilter = document.querySelector('#typeFilter');

    if (!machinesList || !typeFilter) {
        return;
    }

    loadMachines();

    typeFilter.addEventListener('change', showMachines);

    machinesList.addEventListener('click', async event => {
        if (!event.target.classList.contains('delete-machine')) {
            return;
        }

        const id = event.target.dataset.id;

        const response = await fetch('/machines/' + id, {
            method: 'DELETE',
            headers: { 'x-token': getToken() }
        });

        const answer = await response.json();

        if (!response.ok) {
            showMessage(answer.message);
            return;
        }

        showMessage('Машина удалена');
        loadMachines();
    });
}

async function loadMachines() {
    const response = await fetch('/machines');
    machines = await response.json();
    showMachines();
}

function showMachines() {
    const machinesList = document.querySelector('#machinesList');
    const typeFilter = document.querySelector('#typeFilter');

    if (!machinesList || !typeFilter) {
        return;
    }

    const type = typeFilter.value;
    const filtered = type === 'all' ? machines : machines.filter(machine => machine.type === type);

    machinesList.innerHTML = filtered.map(machine => `
        <p class="item">
            ${photoHtml(machine)}
            <b>${safe(machine.name)}</b><br>
            Тип: ${safe(machine.type)}<br>
            Статус: ${safe(machine.status)}<br>
            <a href="machine.html?id=${machine.id}">Подробнее</a><br>
            ${getRole() === 'admin' ? `<button class="delete-machine" data-id="${machine.id}">Удалить</button>` : ''}
        </p>
    `).join('');
}

function initMachinePage() {
    const machineInfo = document.querySelector('#machineInfo');

    if (!machineInfo) {
        return;
    }

    const params = new URLSearchParams(location.search);
    const id = params.get('id');

    if (!id) {
        machineInfo.textContent = 'ID техники не указан';
        return;
    }

    loadOneMachine(id);
}

async function loadOneMachine(id) {
    const machineInfo = document.querySelector('#machineInfo');
    const response = await fetch('/machines/' + id);
    const answer = await response.json();

    if (!response.ok) {
        machineInfo.textContent = answer.message;
        return;
    }

    machineInfo.innerHTML = `
        <p class="item">
            ${photoHtml(answer)}
            <b>${safe(answer.name)}</b><br>
            ID: ${answer.id}<br>
            Тип: ${safe(answer.type)}<br>
            Статус: ${safe(answer.status)}<br>
            Описание: ${safe(answer.description)}
        </p>
    `;
}

function initUsersPage() {
    const usersList = document.querySelector('#usersList');
    const userForm = document.querySelector('#userForm');
    const findUserBtn = document.querySelector('#findUserBtn');

    if (usersList) {
        loadUsers();
    }

    if (userForm) {
        userForm.addEventListener('submit', async event => {
            event.preventDefault();

            const data = {
                name: document.querySelector('#userName').value,
                email: document.querySelector('#userEmail').value,
                age: document.querySelector('#userAge').value,
                password: document.querySelector('#userPassword').value
            };

            const response = await fetch('/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const answer = await response.json();

            if (!response.ok) {
                showMessage(answer.message);
                return;
            }

            userForm.reset();
            showMessage('Пользователь добавлен. Пароль сохранен в виде хэша.');
            loadUsers();
        });
    }

    if (findUserBtn) {
        findUserBtn.addEventListener('click', async () => {
            const id = document.querySelector('#findUserId').value;
            const oneUser = document.querySelector('#oneUser');

            const response = await fetch('/users/' + id);
            const answer = await response.json();

            if (!response.ok) {
                oneUser.textContent = answer.message;
                return;
            }

            oneUser.innerHTML = makeUserHtml(answer);
        });
    }
}

async function loadUsers() {
    const usersList = document.querySelector('#usersList');

    if (!usersList) {
        return;
    }

    const response = await fetch('/users');
    const users = await response.json();

    usersList.innerHTML = users.map(makeUserHtml).join('');
}

function makeUserHtml(user) {
    return `
        <p class="item">
            <b>${safe(user.name)}</b><br>
            ID: ${user.id}<br>
            Email: ${safe(user.email)}<br>
            Возраст: ${user.age || 'не указан'}<br>
            Роль: ${safe(user.role)}
        </p>
    `;
}

function initAdminPage() {
    const machineForm = document.querySelector('#machineForm');

    if (!machineForm) {
        return;
    }

    machineForm.addEventListener('submit', async event => {
        event.preventDefault();

        let photo = '';

        try {
            photo = await readPhotoFile(document.querySelector('#machinePhoto'));
        } catch (error) {
            showMessage(error.message);
            return;
        }

        const data = {
            name: document.querySelector('#machineName').value,
            type: document.querySelector('#machineType').value,
            status: document.querySelector('#machineStatus').value,
            description: document.querySelector('#machineDescription').value,
            photo: photo
        };

        const response = await fetch('/machines', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-token': getToken()
            },
            body: JSON.stringify(data)
        });

        const answer = await response.json();

        if (!response.ok) {
            showMessage(answer.message);
            return;
        }

        machineForm.reset();
        showMessage('Машина добавлена');
    });
}
