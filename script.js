import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';

import {
    getFirestore,
    collection,
    doc,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    writeBatch,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';


// =====================================
// CONFIGURAÇÃO DO FIREBASE
// =====================================

const ADMIN_EMAIL = 'aninhareiss@yahoo.com';

const firebaseConfig = {
  apiKey: "AIzaSyA-0ySzJ-edLBIskqZOo6loE3x47MD2Y78",
  authDomain: "coroinhas-paroquia.firebaseapp.com",
  projectId: "coroinhas-paroquia",
  storageBucket: "coroinhas-paroquia.firebasestorage.app",
  messagingSenderId: "1063327604279",
  appId: "1:1063327604279:web:b7d45d6e973d89f0bee9b2"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const $ = id => document.getElementById(id);


// =====================================
// DADOS DO SISTEMA
// =====================================

let children = [];
let publicChildren = [];
let celebrations = [];
let availabilities = [];
let schedules = [];
let availabilityRequests = [];
let selectedDates = [];

let calendarDate = new Date();
calendarDate.setDate(1);

const months = [
    'janeiro', 'fevereiro', 'março',
    'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro',
    'outubro', 'novembro', 'dezembro'
];

const weekdays = [
    'DOM', 'SEG', 'TER', 'QUA',
    'QUI', 'SEX', 'SÁB'
];


// =====================================
// AVISOS
// =====================================

function showToast(message) {

    const toast = $('toast');

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(window.toastTimeout);

    window.toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}


// =====================================
// NAVEGAÇÃO
// =====================================

function showPage(id) {

    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });

    $(id)?.classList.add('active');

    $('navigation')?.classList.remove('open');

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

    if (id === 'parents') {
        renderCalendar();
        loadPublicChildren();
    }
}

function toggleMenu() {
    $('navigation')?.classList.toggle('open');
}

function showAdminTab(id, button) {

    document.querySelectorAll('.admin-content').forEach(tab => {
        tab.classList.remove('active');
    });

    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.remove('active');
    });

    $(id)?.classList.add('active');

    button?.classList.add('active');
}


// =====================================
// CALENDÁRIO
// =====================================

function dateKey(date) {

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDate(key) {

    const [year, month, day] = key.split('-');

    return `${day}/${month}/${year}`;
}

function renderCalendar() {

    const calendar = $('calendar');

    if (!calendar) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    $('calendarMonth').textContent = months[month];
    $('calendarYear').textContent = year;

    calendar.innerHTML = '';

    weekdays.forEach(day => {

        const element = document.createElement('div');

        element.className = 'calendar-weekday';
        element.textContent = day;

        calendar.append(element);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const lastDay = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {

        const element = document.createElement('div');

        element.className = 'calendar-day empty';

        calendar.append(element);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= lastDay; day++) {

        const date = new Date(year, month, day);
        const key = dateKey(date);

        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'calendar-day';
        button.textContent = day;

        if (date.getTime() === today.getTime()) {
            button.classList.add('today');
        }

        if (selectedDates.includes(key)) {
            button.classList.add('selected');
        }

        const weekday = date.getDay();
        const isWeekend = weekday === 0 || weekday === 6;

        const isSpecialDecemberDay =
            month === 11 && [8, 24, 25, 31].includes(day);

        if (date < today || (!isWeekend && !isSpecialDecemberDay)) {
            button.disabled = true;
            button.classList.add('unavailable');
        }

        button.addEventListener('click', () => {
            if (!button.disabled) toggleDate(key);
        });

        calendar.append(button);
    }

    updateSelectedDates();
}

function toggleDate(key) {

    if (selectedDates.includes(key)) {

        selectedDates = selectedDates.filter(date => date !== key);

    } else {

        selectedDates.push(key);

    }

    selectedDates.sort();

    renderCalendar();
}

function changeMonth(direction) {

    const newDate = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth() + direction,
        1
    );

    const today = new Date();

    const currentMonth = new Date(
        today.getFullYear(),
        today.getMonth(),
        1
    );

    if (newDate < currentMonth) return;

    calendarDate = newDate;

    selectedDates = [];

    renderCalendar();
}

function updateSelectedDates() {

    const count = selectedDates.length;

    if (!$('selectedCount')) return;

    $('selectedCount').textContent =
        count === 1 ? '1 dia' : `${count} dias`;

    $('selectedDates').textContent =
        count
            ? selectedDates.map(formatDate).join(' • ')
            : 'Nenhuma data selecionada.';
}


// =====================================
// NOMES DOS COROINHAS
// =====================================

async function loadPublicChildren() {

    try {

        const snapshot = await getDocs(
            collection(db, 'childrenPublic')
        );

        publicChildren = snapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

    } catch (error) {

        console.error(error);

        showToast('Não foi possível carregar os nomes dos coroinhas.');
    }
}

function normalizeName(name) {

    return name
        .trim()
        .replace(/\s+/g, ' ')
        .toLocaleLowerCase('pt-BR');
}


// =====================================
// CLASSIFICAÇÃO
// =====================================

function levelClass(level) {

    if (level === 'Experiente') return 'experiente';

    if (level === 'Intermediário') return 'intermediario';

    return 'iniciante';
}
// =====================================
// CADASTRO DOS COROINHAS
// =====================================

function renderChildren() {

    const container = $('childrenList');

    if (!container) return;

    container.innerHTML = '';

    if (children.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                Nenhum coroinha cadastrado.
            </div>
        `;

        return;
    }

    children.forEach(child => {

        const item = document.createElement('div');

        item.className = 'list-item';

        const info = document.createElement('div');

        const name = document.createElement('strong');

        name.textContent = child.name;

        const badge = document.createElement('span');

        badge.className = 'level-badge ' + levelClass(child.level);

        badge.textContent = child.level;

        info.append(
            name,
            document.createElement('br'),
            badge
        );

        const actions = document.createElement('div');

        actions.className = 'list-actions';

        const editButton = document.createElement('button');

        editButton.className = 'small-button';
        editButton.textContent = 'Alterar nível';

        editButton.onclick = () => {
            changeChildLevel(child.id);
        };

        const deleteButton = document.createElement('button');

        deleteButton.className = 'small-button delete';
        deleteButton.textContent = 'Excluir';

        deleteButton.onclick = () => {
            deleteChild(child.id);
        };

        actions.append(editButton, deleteButton);

        item.append(info, actions);

        container.append(item);
    });
}


$('childForm')?.addEventListener('submit', async event => {

    event.preventDefault();

    const name = $('newChildName').value.trim();
    const level = $('newChildLevel').value;

    if (!name) {
        return showToast('Informe o nome do coroinha.');
    }

    const duplicated = children.some(child =>
        normalizeName(child.name) === normalizeName(name)
    );

    if (duplicated) {
        return showToast('Este coroinha já está cadastrado.');
    }

    const id = crypto.randomUUID();

    try {

        const batch = writeBatch(db);

        batch.set(doc(db, 'children', id), {
            name,
            level
        });

        batch.set(doc(db, 'childrenPublic', id), {
            name
        });

        await batch.commit();

        event.target.reset();

        await loadAdminData();

        showToast('Coroinha cadastrado!');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível cadastrar o coroinha.');
    }
});


async function changeChildLevel(id) {

    const child = children.find(item => item.id === id);

    if (!child) return;

    const levels = [
        'Experiente',
        'Intermediário',
        'Iniciante'
    ];

    const answer = prompt(
        `Nível atual: ${child.level}\n\n` +
        'Digite o novo nível:\n' +
        '1 - Experiente\n' +
        '2 - Intermediário\n' +
        '3 - Iniciante'
    );

    if (answer === null) return;

    const level = levels[Number(answer) - 1];

    if (!level) {
        return showToast('Opção inválida.');
    }

    try {

        await updateDoc(doc(db, 'children', id), {
            level
        });

        await loadAdminData();

        showToast('Nível atualizado!');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível alterar o nível.');
    }
}


async function deleteChild(id) {

    const child = children.find(item => item.id === id);

    if (!child) return;

    if (!confirm(`Deseja excluir ${child.name}?`)) return;

    try {

        const batch = writeBatch(db);

        batch.delete(doc(db, 'children', id));
        batch.delete(doc(db, 'childrenPublic', id));

        await batch.commit();

        await loadAdminData();

        showToast('Coroinha excluído.');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível excluir.');
    }
}


// =====================================
// ENVIO DE DISPONIBILIDADE
// =====================================

async function submitAvailability() {

    const typedName = $('childName').value.trim();

    if (!typedName) {
        return showToast('Digite o nome completo do coroinha.');
    }

    const child = publicChildren.find(item =>
        normalizeName(item.name) === normalizeName(typedName)
    );

    // Se o nome não estiver cadastrado, salva a solicitação
    // para a administração conferir posteriormente.
    if (!child) {

        if (selectedDates.length === 0) {
            return showToast('Selecione pelo menos um dia.');
        }

        const preferredTimes = [];

        if ($('preferenceMorning')?.checked) {
            preferredTimes.push('morning');
        }

        if ($('preferenceNight')?.checked) {
            preferredTimes.push('night');
        }

        if (preferredTimes.length === 0) {
            return showToast('Selecione pelo menos uma preferência de período.');
        }

        const requestId = crypto.randomUUID();

        try {

            await setDoc(doc(db, 'availabilityRequests', requestId), {

                typedName,

                normalizedName: normalizeName(typedName),

                dates: [...selectedDates],

                preferredTimes,

                status: 'pending',

                submittedAt: new Date().toISOString()

            });

            selectedDates = [];

            $('childName').value = '';

            if ($('preferenceMorning')) {
                $('preferenceMorning').checked = false;
            }

            if ($('preferenceNight')) {
                $('preferenceNight').checked = false;
            }

            renderCalendar();

            return showToast(
                'Nome enviado para conferência da administração!'
            );

        } catch (error) {

            console.error(error);

            return showToast(
                'Não foi possível registrar a solicitação.'
            );
        }
    }

    if (selectedDates.length === 0) {
        return showToast('Selecione pelo menos um dia.');
    }

    const preferredTimes = [];

    if ($('preferenceMorning')?.checked) {
        preferredTimes.push('morning');
    }

    if ($('preferenceNight')?.checked) {
        preferredTimes.push('night');
    }

    if (preferredTimes.length === 0) {
        return showToast('Selecione pelo menos uma preferência de período.');
    }

    const hasSaturday = selectedDates.some(key => {

        const [year, month, day] = key.split('-').map(Number);

        return new Date(year, month - 1, day).getDay() === 6;
    });

    if (hasSaturday && !preferredTimes.includes('night')) {
        return showToast(
            'Aos sábados, é necessário marcar a preferência noite.'
        );
    }

    const childId = child.id;

    const month = calendarDate.getMonth();
    const year = calendarDate.getFullYear();

    const monthKey = `${year}_${month}`;

    const id = `${childId}_${monthKey}`;

    try {

        await setDoc(doc(db, 'availabilities', id), {

            childId,

            dates: [...selectedDates],

            preferredTimes,

            month,

            year,

            monthKey,

            submittedAt: new Date().toISOString()

        });

        selectedDates = [];

        $('childName').value = '';

        if ($('preferenceMorning')) {
            $('preferenceMorning').checked = false;
        }

        if ($('preferenceNight')) {
            $('preferenceNight').checked = false;
        }

        renderCalendar();

        showToast('Disponibilidade enviada!');

    } catch (error) {

        console.error(error);

        showToast(
            'A disponibilidade já foi enviada ou não pôde ser registrada.'
        );
    }
}
// =====================================
// CADASTRO DE CELEBRAÇÕES
// =====================================

function renderCelebrations() {

    const container = $('celebrationsList');

    if (!container) return;

    container.innerHTML = '';

    if (celebrations.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                Nenhuma celebração cadastrada.
            </div>
        `;

        return;
    }

    [...celebrations]
        .sort((a, b) => a.date.localeCompare(b.date))
        .forEach(celebration => {

            const item = document.createElement('div');
            item.className = 'list-item';

            const info = document.createElement('div');

            const name = document.createElement('strong');
            name.textContent = celebration.name;

            const detail = document.createElement('small');
            detail.textContent =
                `${formatDate(celebration.date)} • ${periodLabel(celebrationPeriod(celebration))}`;

            const quantity = document.createElement('span');
            quantity.textContent = `${celebration.total} coroinhas`;

            info.append(
                name,
                document.createElement('br'),
                detail,
                document.createElement('br'),
                quantity
            );

            const actions = document.createElement('div');
            actions.className = 'list-actions';

            const deleteButton = document.createElement('button');
            deleteButton.className = 'small-button delete';
            deleteButton.textContent = 'Excluir';
            deleteButton.onclick = () => {
                deleteCelebration(celebration.id);
            };

            actions.append(deleteButton);
            item.append(info, actions);
            container.append(item);
        });
}


$('celebrationForm')?.addEventListener('submit', async event => {

    event.preventDefault();

    const form = event.currentTarget;
    const getField = id => form.querySelector(`#${id}`);

    const nameField = getField('celebrationName');
    const dateField = getField('celebrationDate');

    const periodField = form.querySelector(
        'input[name="celebrationPeriod"]:checked'
    );

    const experiencedField = getField('neededExperienced');
    const intermediateField = getField('neededIntermediate');
    const beginnersField = getField('neededBeginners');

    if (!nameField || !dateField || !periodField) {
        return showToast(
            'Preencha o nome, a data e o período da celebração.'
        );
    }

    const name = nameField.value.trim();
    const date = dateField.value;
    const period = periodField.value;

    const experienced = Number(experiencedField?.value ?? 1);
    const intermediate = Number(intermediateField?.value ?? 1);
    const beginners = Number(beginnersField?.value ?? 2);

    const total = experienced + intermediate + beginners;

    if (!name || !date) {
        return showToast('Preencha todos os campos da celebração.');
    }

    if (period === 'morning') {

        const [year, month, day] = date.split('-').map(Number);

        if (new Date(year, month - 1, day).getDay() !== 0) {
            return showToast(
                'Celebrações da manhã devem ser aos domingos.'
            );
        }
    }

    if (
        !Number.isInteger(experienced) || experienced < 0 ||
        !Number.isInteger(intermediate) || intermediate < 0 ||
        !Number.isInteger(beginners) || beginners < 0
    ) {
        return showToast('Confira a distribuição por experiência.');
    }

    if (total <= 0) {
        return showToast('Informe a quantidade de coroinhas.');
    }

    const id = crypto.randomUUID();

    try {

        await setDoc(doc(db, 'celebrations', id), {
            name,
            date,
            period,
            experienced,
            intermediate,
            beginners,
            total
        });

        form.reset();

        await loadAdminData();

        showToast('Celebração cadastrada!');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível cadastrar a celebração.');
    }
});


async function deleteCelebration(id) {

    if (!confirm('Deseja excluir esta celebração?')) return;

    try {

        await deleteDoc(doc(db, 'celebrations', id));

        await loadAdminData();

        showToast('Celebração excluída.');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível excluir.');
    }
}


// =====================================
// DISPONIBILIDADES RECEBIDAS
// =====================================

function renderAvailabilities() {

    const container = $('availabilityList');

    if (!container) return;

    container.innerHTML = '';

    if (availabilities.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                Nenhuma disponibilidade recebida.
            </div>
        `;

        return;
    }

    availabilities.forEach(record => {

        const child = children.find(item =>
            item.id === record.childId
        );

        const item = document.createElement('div');

        item.className = 'list-item';

        const info = document.createElement('div');

        const name = document.createElement('strong');

        name.textContent = child?.name || 'Coroinha não encontrado';

        const detail = document.createElement('small');

        const dateText = (record.dates || []).map(formatDate).join(' • ');

        const periods = (record.preferredTimes || [])
            .map(periodLabel)
            .join(' e ');

        detail.textContent = `${dateText} | ${periods}`;

        info.append(
            name,
            document.createElement('br'),
            detail
        );

        item.append(info);

        container.append(item);
    });
}
// =====================================
// SOLICITAÇÕES DE NOMES NÃO RECONHECIDOS
// =====================================

function renderAvailabilityRequests() {

    const container = $('availabilityRequestsList');

    if (!container) return;

    container.innerHTML = '';

    if (!availabilityRequests.length) {

        container.innerHTML = `
            <div class="empty-state">
                Nenhuma solicitação pendente.
            </div>
        `;

        return;
    }

    availabilityRequests
        .filter(request => request.status === 'pending')
        .forEach(request => {

            const item = document.createElement('article');

            item.className = 'list-item request-item';

            const info = document.createElement('div');

            const name = document.createElement('strong');

            name.textContent = request.typedName || 'Nome não informado';

            const details = document.createElement('small');

            details.textContent =
                `${(request.dates || []).map(formatDate).join(' • ')} | ` +
                `${(request.preferredTimes || []).map(periodLabel).join(' e ')}`;

            info.append(
                name,
                document.createElement('br'),
                details
            );

            const actions = document.createElement('div');

            actions.className = 'list-actions';

            const select = document.createElement('select');

            select.className = 'request-child-select';

            select.innerHTML =
                '<option value="">Associar a cadastro...</option>';

            children.forEach(child => {

                const option = document.createElement('option');

                option.value = child.id;
                option.textContent = child.name;

                select.append(option);
            });

            const register = document.createElement('button');

            register.className = 'small-button';
            register.textContent = 'Cadastrar nome';

            register.onclick = () => {
                registerRequestChild(request.id);
            };

            const move = document.createElement('button');

            move.className = 'small-button';
            move.textContent = 'Mover para disponibilidade';

            move.onclick = () => {
                moveRequestToAvailability(request.id, select.value);
            };

            actions.append(select, register, move);

            item.append(info, actions);

            container.append(item);
        });
}


async function registerRequestChild(requestId) {

    const request = availabilityRequests.find(item =>
        item.id === requestId
    );

    if (!request) return;

    const name = request.typedName.trim();

    if (!name) {
        return showToast('A solicitação não contém um nome válido.');
    }

    const existing = children.find(child =>
        normalizeName(child.name) === normalizeName(name)
    );

    if (existing) {
        return moveRequestToAvailability(requestId, existing.id);
    }

    const levelInput = prompt(
        'Informe o nível do coroinha:\n' +
        '1 - Experiente\n' +
        '2 - Intermediário\n' +
        '3 - Iniciante'
    );

    if (levelInput === null) return;

    const level = {
        '1': 'Experiente',
        '2': 'Intermediário',
        '3': 'Iniciante'
    }[levelInput.trim()];

    if (!level) {
        return showToast('Nível inválido.');
    }

    try {

        const id = crypto.randomUUID();

        const batch = writeBatch(db);

        batch.set(doc(db, 'children', id), {
            name,
            level
        });

        batch.set(doc(db, 'childrenPublic', id), {
            name
        });

        await batch.commit();

        await loadAdminData();

        await moveRequestToAvailability(requestId, id);

    } catch (error) {

        console.error(error);

        showToast('Não foi possível cadastrar o coroinha.');
    }
}


async function moveRequestToAvailability(requestId, childId) {

    const request = availabilityRequests.find(item =>
        item.id === requestId
    );

    if (!request) return;

    if (!childId) {
        return showToast(
            'Selecione ou cadastre o coroinha antes de mover.'
        );
    }

    const [year, month] =
        (request.dates?.[0] || '').split('-').map(Number);

    if (!year || !month) {
        return showToast(
            'A solicitação não possui uma data válida.'
        );
    }

    const monthIndex = month - 1;

    const monthKey = `${year}_${monthIndex}`;

    const availabilityId = `${childId}_${monthKey}`;

    try {

        const existing = availabilities.find(item =>
            item.id === availabilityId
        );

        const mergedDates = [
            ...new Set([
                ...(existing?.dates || []),
                ...(request.dates || [])
            ])
        ].sort();

        const mergedTimes = [
            ...new Set([
                ...(existing?.preferredTimes || []),
                ...(request.preferredTimes || [])
            ])
        ];

        await setDoc(doc(db, 'availabilities', availabilityId), {

            childId,

            dates: mergedDates,

            preferredTimes: mergedTimes,

            month: monthIndex,

            year,

            monthKey,

            submittedAt:
                existing?.submittedAt ||
                request.submittedAt ||
                new Date().toISOString()

        });

        await updateDoc(doc(db, 'availabilityRequests', requestId), {

            status: 'moved',

            linkedChildId: childId,

            movedAt: new Date().toISOString()

        });

        await loadAdminData();

        showToast('Solicitação movida para disponibilidades!');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível mover a solicitação.');
    }
}


// =====================================
// RESUMO ADMINISTRATIVO
// =====================================

function updateDashboard() {

    if ($('totalChildren')) {
        $('totalChildren').textContent = children.length;
    }

    if ($('totalCelebrations')) {
        $('totalCelebrations').textContent = celebrations.length;
    }

    if ($('totalAvailabilities')) {
        $('totalAvailabilities').textContent = availabilities.length;
    }

    renderAvailabilities();
}


// =====================================
// GERAÇÃO DAS ESCALAS
// =====================================

function celebrationPeriod(celebration) {

    if (
        celebration?.period === 'morning' ||
        celebration?.period === 'night'
    ) {
        return celebration.period;
    }

    const hour = Number(
        String(celebration?.time || '00:00').split(':')[0]
    );

    return hour < 12 ? 'morning' : 'night';
}


function periodLabel(period) {

    return period === 'morning' ? 'Manhã' : 'Noite';
}


function isAvailableForCelebration(record, celebration) {

    if (!(record.dates || []).includes(celebration.date)) {
        return false;
    }

    const period = celebrationPeriod(celebration);

    if (period === 'morning') {

        const [year, month, day] =
            celebration.date.split('-').map(Number);

        if (new Date(year, month - 1, day).getDay() !== 0) {
            return false;
        }
    }

    return (record.preferredTimes || []).includes(period);
}
// =====================================
// EXIBIÇÃO DAS ESCALAS EM TABELA
// =====================================

function renderSchedules() {

    const container = $('scheduleList');

    if (!container) return;

    container.innerHTML = '';

    if (schedules.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                Nenhuma escala gerada.
            </div>
        `;

        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'schedule-table-wrapper';

    const table = document.createElement('table');
    table.className = 'schedule-table';

    table.innerHTML = `
        <thead>
            <tr>
                <th>Data</th>
                <th>Celebração</th>
                <th>Período</th>
                <th>Coroinhas escalados</th>
                <th>Situação</th>
                <th>Ação</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;

    const tbody = table.querySelector('tbody');

    [...schedules]
        .sort((a, b) => {

            const dateComparison =
                a.celebration.date.localeCompare(b.celebration.date);

            if (dateComparison !== 0) return dateComparison;

            return celebrationPeriod(a.celebration)
                .localeCompare(celebrationPeriod(b.celebration));
        })
        .forEach(schedule => {

            const row = document.createElement('tr');

            const dateCell = document.createElement('td');
            dateCell.textContent =
                formatDate(schedule.celebration.date);

            const celebrationCell = document.createElement('td');
            celebrationCell.textContent =
                schedule.celebration.name;

            const periodCell = document.createElement('td');

            const periodBadge = document.createElement('span');
            periodBadge.className = 'period-badge';
            periodBadge.textContent =
                periodLabel(celebrationPeriod(schedule.celebration));

            periodCell.append(periodBadge);

            const childrenCell = document.createElement('td');
            childrenCell.className = 'schedule-children-cell';

            if (schedule.children.length === 0) {

                childrenCell.textContent = 'Nenhum coroinha escalado';

            } else {

                schedule.children.forEach(child => {

                    const person = document.createElement('div');
                    person.className = 'schedule-person';

                    person.textContent =
                        `${child.name} (${child.level})`;

                    childrenCell.append(person);
                });
            }

            const statusCell = document.createElement('td');

            const status = document.createElement('span');

            status.className = schedule.complete
                ? 'schedule-status complete'
                : 'schedule-status incomplete';

            status.textContent = schedule.complete
                ? 'Completa'
                : 'Incompleta';

            statusCell.append(status);

            const actionCell = document.createElement('td');

            const editButton = document.createElement('button');

            editButton.className = 'small-button';
            editButton.textContent = 'Editar';

            editButton.onclick = () => {
                editSchedule(schedule.id);
            };

            const deleteButton = document.createElement('button');

            deleteButton.className = 'small-button';
            deleteButton.textContent = 'Excluir';

            deleteButton.onclick = () => {
                deleteSchedule(schedule.id);
            };

            actionCell.append(editButton, deleteButton);

            row.append(
                dateCell,
                celebrationCell,
                periodCell,
                childrenCell,
                statusCell,
                actionCell
            );

            tbody.append(row);
        });

    wrapper.append(table);
    container.append(wrapper);

    // CARTAZ ALTERNATIVO
    const poster = document.createElement('section');
    poster.className = 'schedule-poster';

    const posterHeader = document.createElement('header');

    posterHeader.innerHTML = `
        <span class="poster-kicker">PARÓQUIA • SERVIÇO • FÉ</span>
        <h2>Escala de Serviço</h2>
        <p>Coroinhas</p>
    `;

    poster.append(posterHeader);

    [...schedules]
        .sort((a, b) =>
            a.celebration.date.localeCompare(b.celebration.date)
        )
        .forEach(schedule => {

            const card = document.createElement('article');
            card.className = 'poster-event';

            const date = document.createElement('div');
            date.className = 'poster-date';
            date.textContent = formatDate(schedule.celebration.date);

            const content = document.createElement('div');
            content.className = 'poster-event-content';

            const title = document.createElement('h3');
            title.textContent = schedule.celebration.name;

            const period = document.createElement('span');
            period.className = 'period-badge';
            period.textContent =
                periodLabel(celebrationPeriod(schedule.celebration));

            const names = document.createElement('p');

            names.textContent = schedule.children.length
                ? schedule.children.map(child => child.name).join(' • ')
                : 'Vagas em aberto';

            content.append(title, period, names);
            card.append(date, content);
            poster.append(card);
        });

    const footer = document.createElement('footer');

    footer.textContent =
        'Servir com amor, dedicação e alegria.';

    poster.append(footer);
    container.append(poster);

    const toggle = document.createElement('button');

    toggle.className = 'small-button poster-toggle';
    toggle.textContent = 'Alternar tabela / cartaz';

    toggle.onclick = () => {

        poster.classList.toggle('poster-only');
        wrapper.classList.toggle('table-hidden');
    };

    container.insertBefore(toggle, wrapper);
}


// =====================================
// GERAÇÃO AUTOMÁTICA DAS ESCALAS
// =====================================

async function generateSchedule() {

    if (!celebrations.length) {
        return showToast('Cadastre as celebrações primeiro.');
    }

    if (!children.length) {
        return showToast('Cadastre os coroinhas primeiro.');
    }

    if (!availabilities.length) {
        return showToast('Ainda não existem disponibilidades.');
    }

    const counts = Object.fromEntries(
        children.map(child => [child.id, 0])
    );

    const result = [];

    let incomplete = false;

    const sortedCelebrations = [...celebrations].sort((a, b) => {

        const dateComparison = a.date.localeCompare(b.date);

        if (dateComparison !== 0) return dateComparison;

        return celebrationPeriod(a).localeCompare(
            celebrationPeriod(b)
        );
    });

    sortedCelebrations.forEach(celebration => {

        const selected = [];

        const targets = [
            { level: 'Experiente', quantity: celebration.experienced },
            { level: 'Intermediário', quantity: celebration.intermediate },
            { level: 'Iniciante', quantity: celebration.beginners }
        ];

        const isCandidate = child =>
            availabilities.some(record =>
                record.childId === child.id &&
                isAvailableForCelebration(record, celebration)
            ) && !selected.some(item => item.id === child.id);

        const chooseCandidate = candidates => {

            candidates.sort((a, b) =>
                counts[a.id] - counts[b.id] ||
                a.name.localeCompare(b.name, 'pt-BR')
            );

            if (!candidates.length) return false;

            const chosen = candidates[0];

            selected.push(chosen);
            counts[chosen.id]++;

            return true;
        };

        // Primeiro tenta cumprir a distribuição configurada.
        targets.forEach(target => {

            for (let i = 0; i < target.quantity; i++) {

                const candidates = children.filter(child =>
                    child.level === target.level && isCandidate(child)
                );

                chooseCandidate(candidates);
            }
        });

        // Se faltarem vagas, completa com qualquer nível disponível.
        while (selected.length < celebration.total) {

            const remaining = children.filter(isCandidate);

            if (!chooseCandidate(remaining)) break;
        }

        if (selected.length < celebration.total) {
            incomplete = true;
        }

        result.push({
            id: crypto.randomUUID(),
            celebration,
            children: selected,
            complete: selected.length === celebration.total
        });
    });

    try {

        const batch = writeBatch(db);

        result.forEach(schedule => {

            batch.set(
                doc(db, 'schedules', schedule.id),
                {
                    celebrationId: schedule.celebration.id,
                    celebration: schedule.celebration,
                    children: schedule.children,
                    complete: schedule.complete
                }
            );
        });

        await batch.commit();

        await loadAdminData();

        showToast(
            incomplete
                ? 'Algumas celebrações ficaram com vagas pendentes.'
                : 'Escalas geradas com sucesso!'
        );

    } catch (error) {

        console.error(error);

        showToast('Não foi possível salvar as escalas.');
    }
}


// =====================================
// EDIÇÃO MANUAL DAS ESCALAS
// =====================================

async function editSchedule(id) {

    const schedule = schedules.find(item => item.id === id);

    if (!schedule) return;

    const available = children.filter(child =>
        availabilities.some(record =>
            record.childId === child.id &&
            isAvailableForCelebration(record, schedule.celebration)
        )
    );

    const current = schedule.children
        .map(child => child.name)
        .join('\n');

    const availableText = available.length
        ? available.map(child =>
            `${child.name} (${child.level})`
        ).join('\n')
        : 'Nenhum coroinha com disponibilidade registrada.';

    const edited = prompt(
        `Edite a escala: um nome por linha. Você pode apagar, digitar ou substituir nomes.\n\nDisponíveis nesta celebração:\n${availableText}\n\nNomes escalados:`,
        current
    );

    if (edited === null) return;

    const names = edited
        .split('\n')
        .map(name => name.trim())
        .filter(Boolean);

    const updated = [];
    const seen = new Set();

    for (const name of names) {

        const child = children.find(item =>
            normalizeName(item.name) === normalizeName(name)
        );

        if (!child) {
            return showToast(
                `O nome "${name}" não está cadastrado. Cadastre-o antes de salvar.`
            );
        }

        if (seen.has(child.id)) {
            return showToast(`${child.name} aparece mais de uma vez.`);
        }

        seen.add(child.id);

        updated.push({
            id: child.id,
            name: child.name,
            level: child.level
        });
    }

    try {

        await updateDoc(doc(db, 'schedules', id), {

            children: updated,

            complete: updated.length >=
                Number(schedule.celebration.total || 0)

        });

        await loadAdminData();

        showToast('Escala atualizada manualmente!');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível atualizar a escala.');
    }
}


async function deleteSchedule(id) {

    const confirmed = confirm(
        'Tem certeza de que deseja excluir esta escala?'
    );

    if (!confirmed) return;

    try {

        await deleteDoc(doc(db, 'schedules', id));

        await loadAdminData();

        showToast('Escala excluída com sucesso.');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível excluir a escala.');
    }
}
// =====================================
// CARREGAMENTO DOS DADOS ADMINISTRATIVOS
// =====================================

async function loadAdminData() {

    if (!auth.currentUser || auth.currentUser.email !== ADMIN_EMAIL) {
        return;
    }

    try {

        const [
            childrenSnapshot,
            celebrationsSnapshot,
            availabilitiesSnapshot,
            schedulesSnapshot,
            requestsSnapshot
        ] = await Promise.all([

            getDocs(collection(db, 'children')),

            getDocs(collection(db, 'celebrations')),

            getDocs(collection(db, 'availabilities')),

            getDocs(collection(db, 'schedules')),

            getDocs(collection(db, 'availabilityRequests'))

        ]);

        children = childrenSnapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        celebrations = celebrationsSnapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        availabilities = availabilitiesSnapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        schedules = schedulesSnapshot.docs.map(document => ({
            id: document.id,
            ...document.data(),
            celebration: document.data().celebration,
            children: document.data().children || []
        }));

        availabilityRequests = requestsSnapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        renderChildren();
        renderCelebrations();
        renderSchedules();
        renderAvailabilityRequests();
        updateDashboard();

    } catch (error) {

        console.error(error);

        showToast(
            'Erro ao carregar os dados. Verifique as regras do Firestore.'
        );
    }
}


// =====================================
// LOGIN E LOGOUT
// =====================================

$('loginForm')?.addEventListener('submit', async event => {

    event.preventDefault();

    if (ADMIN_EMAIL === 'SEU_EMAIL_ADMIN') {
        return showToast('Configure ADMIN_EMAIL no script.js.');
    }

    try {

        await signInWithEmailAndPassword(
            auth,
            ADMIN_EMAIL,
            $('adminPassword').value
        );

        $('adminPassword').value = '';

    } catch (error) {

        console.error(error);

        showToast('Não foi possível entrar. Confira a senha.');

        $('adminPassword').value = '';
    }
});


async function logout() {

    try {

        await signOut(auth);

        showPage('home');

        showToast('Sessão encerrada.');

    } catch (error) {

        console.error(error);

        showToast('Não foi possível sair.');
    }
}


// =====================================
// AUTENTICAÇÃO
// =====================================

onAuthStateChanged(auth, async user => {

    if (user && user.email === ADMIN_EMAIL) {

        showPage('adminPanel');

        await loadAdminData();

    } else if (user) {

        await signOut(auth);

        showPage('home');
    }
});


// =====================================
// INICIALIZAÇÃO
// =====================================

Object.assign(window, {
    showPage,
    toggleMenu,
    showAdminTab,
    changeMonth,
    submitAvailability,
    generateSchedule,
    logout
});

renderCalendar();

loadPublicChildren();