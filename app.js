// --- State Management ---
const STORAGE_KEY = 'finflow_data';

// Default State Structure
let state = {
    users: [
        { id: '1', name: 'Personal', avatarSeed: 'Felix' }
    ],
    currentUserId: '1',
    transactions: [
        // Example structure
        // { id: 'tx1', userId: '1', amount: 120.50, type: 'expense', category: 'groceries', desc: 'Walmart', date: '2023-10-27T10:00:00.000Z' }
    ]
};

// --- DOM Elements ---
// Modals
const txModal = document.getElementById('transaction-modal');
const userModal = document.getElementById('user-modal');

// Buttons
const openTxModalBtn = document.getElementById('open-transaction-modal-btn');
const closeTxModalBtn = document.getElementById('close-modal-btn');
const addUserBtn = document.getElementById('add-user-btn');
const closeUserModalBtn = document.getElementById('close-user-modal-btn');

// Forms
const txForm = document.getElementById('transaction-form');
const userForm = document.getElementById('user-form');

// Inputs
const userDropdown = document.getElementById('user-dropdown');
const currentUserAvatar = document.getElementById('current-user-avatar');

// Display
const balanceEl = document.getElementById('total-balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const txListEl = document.getElementById('transaction-list');


// --- Initialization ---
function init() {
    loadState();
    setupEventListeners();
    updateUI();
}

function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        state = JSON.parse(saved);
        // Ensure older state objects have arrays
        if (!state.users) state.users = [{ id: '1', name: 'Personal', avatarSeed: 'Felix' }];
        if (!state.currentUserId) state.currentUserId = state.users[0].id;
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// --- Event Listeners ---
function setupEventListeners() {
    // Transaction Modal
    openTxModalBtn.addEventListener('click', () => toggleModal(txModal, true));
    closeTxModalBtn.addEventListener('click', () => toggleModal(txModal, false));
    txModal.addEventListener('click', (e) => {
        if(e.target === txModal) toggleModal(txModal, false);
    });

    // User Modal
    addUserBtn.addEventListener('click', () => toggleModal(userModal, true));
    closeUserModalBtn.addEventListener('click', () => toggleModal(userModal, false));
    userModal.addEventListener('click', (e) => {
        if(e.target === userModal) toggleModal(userModal, false);
    });

    // Forms
    txForm.addEventListener('submit', handleAddTransaction);
    userForm.addEventListener('submit', handleAddUser);

    // User Switch
    userDropdown.addEventListener('change', handleUserSwitch);
}

// --- Helpers ---
function toggleModal(modal, show) {
    if (show) {
        modal.classList.remove('hidden');
    } else {
        modal.classList.add('hidden');
        if(modal === txModal) txForm.reset();
        if(modal === userModal) userForm.reset();
    }
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

function generateId() {
    return Math.random().toString(36).substring(2, 9);
}

const categoryIcons = {
    food: 'ph-hamburger',
    transport: 'ph-car',
    shopping: 'ph-bag',
    utilities: 'ph-lightbulb',
    entertainment: 'ph-popcorn',
    salary: 'ph-money',
    other: 'ph-receipt'
};

// --- Handlers ---
function handleUserSwitch(e) {
    state.currentUserId = e.target.value;
    saveState();
    updateUI();
}

function handleAddUser(e) {
    e.preventDefault();
    const nameInput = document.getElementById('user-name-input').value;
    
    // Pick a random seed for the avatar
    const randomSeeds = ['Max', 'Milo', 'Luna', 'Lily', 'Leo', 'Bella', 'Charlie'];
    const seed = randomSeeds[Math.floor(Math.random() * randomSeeds.length)];

    const newUser = {
        id: generateId(),
        name: nameInput,
        avatarSeed: seed
    };

    state.users.push(newUser);
    state.currentUserId = newUser.id; // Auto switch to new user
    
    saveState();
    toggleModal(userModal, false);
    updateUI();
}

function handleAddTransaction(e) {
    e.preventDefault();
    
    const desc = document.getElementById('desc-input').value;
    const amount = parseFloat(document.getElementById('amount-input').value);
    const type = document.getElementById('type-input').value;
    const category = document.getElementById('category-input').value;

    const tx = {
        id: generateId(),
        userId: state.currentUserId,
        desc,
        amount,
        type,
        category,
        date: new Date().toISOString()
    };

    state.transactions.push(tx);
    // Sort transactions newest first
    state.transactions.sort((a,b) => new Date(b.date) - new Date(a.date));
    
    saveState();
    toggleModal(txModal, false);
    updateUI();
}

function deleteTransaction(id) {
    state.transactions = state.transactions.filter(tx => tx.id !== id);
    saveState();
    updateUI();
}

// --- UI Updates ---
function updateUI() {
    updateUserDropdown();
    updateDashboard();
    renderTransactions();
}

function updateUserDropdown() {
    userDropdown.innerHTML = state.users.map(u => 
        `<option value="${u.id}" ${u.id === state.currentUserId ? 'selected' : ''}>${u.name}</option>`
    ).join('');

    const currentUser = state.users.find(u => u.id === state.currentUserId);
    if(currentUser) {
        currentUserAvatar.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.avatarSeed}`;
    }
}

function updateDashboard() {
    // Filter transactions for current user only
    const userTxs = state.transactions.filter(tx => tx.userId === state.currentUserId);

    let income = 0;
    let expense = 0;

    userTxs.forEach(tx => {
        if (tx.type === 'income') income += tx.amount;
        else if (tx.type === 'expense') expense += tx.amount;
    });

    const balance = income - expense;

    balanceEl.textContent = formatCurrency(balance);
    incomeEl.textContent = formatCurrency(income);
    expenseEl.textContent = formatCurrency(expense);

    // Dynamic color for balance
    if (balance < 0) {
        balanceEl.classList.add('text-red');
        balanceEl.classList.remove('text-green');
    } else if (balance > 0) {
        balanceEl.classList.add('text-green');
        balanceEl.classList.remove('text-red');
    } else {
        balanceEl.classList.remove('text-green', 'text-red');
    }
}

function renderTransactions() {
    const userTxs = state.transactions.filter(tx => tx.userId === state.currentUserId);

    if (userTxs.length === 0) {
        txListEl.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-receipt-x"></i>
                <p>No transactions yet.<br>Click "Add Transaction" to start.</p>
            </div>
        `;
        return;
    }

    txListEl.innerHTML = userTxs.map(tx => {
        const isIncome = tx.type === 'income';
        const iconClass = categoryIcons[tx.category] || 'ph-receipt';
        
        // Format relative date nicely (e.g., "Today", "Yesterday", or string)
        const d = new Date(tx.date);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        return `
            <div class="transaction-item">
                <div class="tx-info">
                    <div class="tx-icon"><i class="ph ${iconClass}"></i></div>
                    <div class="tx-details">
                        <h4>${tx.desc}</h4>
                        <p>${dateStr} • <span style="text-transform: capitalize;">${tx.category}</span></p>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div class="tx-amount ${isIncome ? 'text-green' : 'text-red'}">
                        ${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}
                    </div>
                    <button class="icon-btn" onclick="deleteTransaction('${tx.id}')" style="color: var(--text-tertiary); opacity: 0.5;">
                        <i class="ph-fill ph-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}


// Start App
init();
