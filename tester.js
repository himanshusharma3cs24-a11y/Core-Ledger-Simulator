
let accounts = [
    { name: "Cash", type: "Asset", openingBalance: 0, balance: 0 },
    { name: "Bank", type: "Asset", openingBalance: 0, balance: 0 },
    { name: "Capital", type: "Capital / Equity", openingBalance: 0, balance: 0 },
    { name: "Sales", type: "Income", openingBalance: 0, balance: 0 },
    { name: "Expenses", type: "Expense", openingBalance: 0, balance: 0 }
];


let transactions = [];
let nextTransactionId = 1;

const STORAGE_KEYS = {
    accounts: "coreLedger_accounts",
    transactions: "coreLedger_transactions",
    nextTransactionId: "coreLedger_nextTransactionId"
};

function saveLedgerData() {
    try {
        localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
        localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
        localStorage.setItem(STORAGE_KEYS.nextTransactionId, String(nextTransactionId));
    } catch (error) {
        console.error("Could not save ledger data:", error);
        alert("Data could not be saved in this browser. Please check browser storage settings.");
    }
}

function loadLedgerData() {
    try {
        const savedAccounts = localStorage.getItem(STORAGE_KEYS.accounts);
        const savedTransactions = localStorage.getItem(STORAGE_KEYS.transactions);
        const savedNextId = localStorage.getItem(STORAGE_KEYS.nextTransactionId);

        if (savedAccounts) {
            const parsedAccounts = JSON.parse(savedAccounts);

            if (Array.isArray(parsedAccounts)) {
                accounts = parsedAccounts.map(function(account) {
                    const openingBalance = Number(
                        account.openingBalance !== undefined
                            ? account.openingBalance
                            : account.balance || 0
                    );

                    return {
                        name: String(account.name),
                        type: String(account.type),
                        openingBalance: Number.isFinite(openingBalance) ? openingBalance : 0,
                        balance: Number.isFinite(Number(account.balance))
                            ? Number(account.balance)
                            : openingBalance
                    };
                });
            }
        }

        if (savedTransactions) {
            const parsedTransactions = JSON.parse(savedTransactions);

            if (Array.isArray(parsedTransactions)) {
                transactions = parsedTransactions
                    .filter(function(transaction) {
                        return transaction &&
                            transaction.name &&
                            transaction.date &&
                            transaction.debitAccount &&
                            transaction.creditAccount &&
                            Number.isFinite(Number(transaction.amount)) &&
                            Number(transaction.amount) > 0;
                    })
                    .map(function(transaction) {
                        return {
                            id: Number(transaction.id),
                            name: String(transaction.name),
                            date: String(transaction.date),
                            debitAccount: String(transaction.debitAccount),
                            creditAccount: String(transaction.creditAccount),
                            amount: Number(transaction.amount)
                        };
                    });
            }
        }

        const largestId = transactions.reduce(function(maxId, transaction) {
            return Math.max(maxId, Number(transaction.id) || 0);
        }, 0);

        const storedNextId = Number(savedNextId);

        nextTransactionId = Number.isFinite(storedNextId) && storedNextId > largestId
            ? storedNextId
            : largestId + 1;

        recalculateAccountBalances();

    } catch (error) {
        console.error("Could not load saved ledger data:", error);
        alert("Saved ledger data could not be read. The page will start with default data.");
    }
}


function displayAccounts() {
    const table = document.getElementById("accountTableBody");
    if (!table) return;

    table.innerHTML = "";

    accounts.forEach(function(account) {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = account.name;

        const typeCell = document.createElement("td");
        typeCell.textContent = account.type;

        const balanceCell = document.createElement("td");
        balanceCell.textContent = "₹ " + account.balance.toFixed(2);

        row.append(nameCell, typeCell, balanceCell);
        table.appendChild(row);
    });
}

function updateAccountDropdowns() {
    const debitSelect = document.getElementById("debitAccount");
    const creditSelect = document.getElementById("creditAccount");
    const filterDebit = document.getElementById("filterDebitAccount");
    const filterCredit = document.getElementById("filterCreditAccount");

    if (debitSelect) debitSelect.innerHTML = '<option value="">Select Debit Account</option>';
    if (creditSelect) creditSelect.innerHTML = '<option value="">Select Credit Account</option>';
    if (filterDebit) filterDebit.innerHTML = '<option value="">All Debit Accounts</option>';
    if (filterCredit) filterCredit.innerHTML = '<option value="">All Credit Accounts</option>';

    accounts.forEach(function(account) {
        [
            [debitSelect, account.name],
            [creditSelect, account.name],
            [filterDebit, account.name],
            [filterCredit, account.name]
        ].forEach(function(item) {
            const select = item[0];
            if (!select) return;

            const option = document.createElement("option");
            option.value = account.name;
            option.textContent = account.name;
            select.appendChild(option);
        });
    });
}

function addAccount() {
    const nameInput = document.getElementById("accountName");
    const typeInput = document.getElementById("accountType");
    const balanceInput = document.getElementById("openingBalance");

    const name = nameInput.value.trim();
    const type = typeInput.value;
    const openingBalance = Number(balanceInput.value);

    if (!name || !type || balanceInput.value === "") {
        alert("Please fill all account details!");
        return;
    }

    if (!Number.isFinite(openingBalance) || openingBalance < 0) {
        alert("Please enter a valid opening balance!");
        return;
    }

    const exists = accounts.some(function(account) {
        return account.name.toLowerCase() === name.toLowerCase();
    });

    if (exists) {
        alert("This account already exists!");
        return;
    }

    accounts.push({
        name: name,
        type: type,
        openingBalance: openingBalance,
        balance: openingBalance
    });

    saveLedgerData();
    displayAccounts();
    updateAccountDropdowns();
    displayTransactions();
    updateTrialBalance();

    nameInput.value = "";
    typeInput.value = "";
    balanceInput.value = "";

    alert("Account added successfully!");
}

function isDebitNormal(account) {
    return account.type === "Asset" || account.type === "Expense";
}

// 7. APPLY OR REVERSE TRANSACTION EFFECT
function applyTransactionEffect(transaction, direction) {
    const debit = accounts.find(function(account) {
        return account.name === transaction.debitAccount;
    });

    const credit = accounts.find(function(account) {
        return account.name === transaction.creditAccount;
    });

    if (!debit || !credit) {
        throw new Error("Transaction account could not be found.");
    }

    debit.balance += (isDebitNormal(debit)
        ? transaction.amount
        : -transaction.amount) * direction;

    credit.balance += (isDebitNormal(credit)
        ? -transaction.amount
        : transaction.amount) * direction;
}

function recalculateAccountBalances() {
    accounts.forEach(function(account) {
        account.balance = account.openingBalance;
    });

    transactions.forEach(function(transaction) {
        applyTransactionEffect(transaction, 1);
    });
}

function setupTransactionForm() {
    const transactionForm = document.getElementById("transactionForm");
    if (!transactionForm) return;

    transactionForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const name = document.getElementById("transactionName").value.trim();
        const date = document.getElementById("transactionDate").value;
        const debitAccount = document.getElementById("debitAccount").value;
        const creditAccount = document.getElementById("creditAccount").value;

        const amountInput = document.getElementById("transactionAmount");
        const amount = Number(amountInput.value);

        if (!name || !date || !debitAccount || !creditAccount || amountInput.value === "") {
            alert("Please fill all transaction details!");
            return;
        }

        if (debitAccount === creditAccount) {
            alert("Debit and Credit accounts cannot be the same!");
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            alert("Please enter a valid transaction amount!");
            return;
        }

        const debitExists = accounts.some(account => account.name === debitAccount);
        const creditExists = accounts.some(account => account.name === creditAccount);

        if (!debitExists || !creditExists) {
            alert("Selected account not found!");
            return;
        }

        const newTransaction = {
            id: nextTransactionId++,
            name: name,
            date: date,
            debitAccount: debitAccount,
            creditAccount: creditAccount,
            amount: amount
        };

        transactions.push(newTransaction);

        recalculateAccountBalances();
        saveLedgerData();
        refreshLedgerViews();

        transactionForm.reset();

        alert("Transaction added successfully!");
    });
}

// 10. DISPLAY TRANSACTIONS
function displayTransactions() {
    const table = document.getElementById("transactionTableBody");
    if (!table) return;

    table.innerHTML = "";

    if (transactions.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;">
                    No transactions available yet.
                </td>
            </tr>
        `;
        return;
    }

    const searchValue = document.getElementById("searchTransaction")?.value.trim().toLowerCase() || "";
    const filterDate = document.getElementById("filterDate")?.value || "";
    const filterDebit = document.getElementById("filterDebitAccount")?.value || "";
    const filterCredit = document.getElementById("filterCreditAccount")?.value || "";

    const filteredTransactions = transactions.filter(function(transaction) {
        return transaction.name.toLowerCase().includes(searchValue) &&
            (!filterDate || transaction.date === filterDate) &&
            (!filterDebit || transaction.debitAccount === filterDebit) &&
            (!filterCredit || transaction.creditAccount === filterCredit);
    });

    if (filteredTransactions.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;">
                    No matching transactions found.
                </td>
            </tr>
        `;
        return;
    }

    filteredTransactions.slice().reverse().forEach(function(transaction) {
        const row = document.createElement("tr");

        const values = [
            transaction.date,
            transaction.name,
            transaction.debitAccount,
            transaction.creditAccount,
            "₹ " + transaction.amount.toFixed(2),
            "Completed"
        ];

        values.forEach(function(value, index) {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 5) cell.classList.add("status");

            row.appendChild(cell);
        });

        const actionsCell = document.createElement("td");
        const actions = document.createElement("div");
        actions.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "action-btn edit-btn";
        editButton.textContent = "Edit";
        editButton.dataset.action = "edit";
        editButton.dataset.id = String(transaction.id);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "action-btn delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = String(transaction.id);

        actions.append(editButton, deleteButton);
        actionsCell.appendChild(actions);
        row.appendChild(actionsCell);
        table.appendChild(row);
    });
}


function editTransaction(transactionId) {
    const transaction = transactions.find(item => item.id === transactionId);

    if (!transaction) {
        alert("Transaction not found!");
        return;
    }

    const newName = prompt("Enter transaction name:", transaction.name);
    if (newName === null) return;

    const newDate = prompt("Enter transaction date (YYYY-MM-DD):", transaction.date);
    if (newDate === null) return;

    const accountNames = accounts.map(account => account.name);
    const accountListMessage = "Available accounts: " + accountNames.join(", ");

    const newDebit = prompt(
        "Enter debit account name exactly as shown.\n" + accountListMessage,
        transaction.debitAccount
    );
    if (newDebit === null) return;

    const newCredit = prompt(
        "Enter credit account name exactly as shown.\n" + accountListMessage,
        transaction.creditAccount
    );
    if (newCredit === null) return;

    const amountText = prompt("Enter transaction amount:", String(transaction.amount));
    if (amountText === null) return;

    const amount = Number(amountText);
    const trimmedName = newName.trim();

    if (!trimmedName || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
        alert("Please enter a valid transaction name and date (YYYY-MM-DD).");
        return;
    }

    if (newDebit === newCredit) {
        alert("Debit and Credit accounts cannot be the same!");
        return;
    }

    const debitExists = accounts.some(account => account.name === newDebit);
    const creditExists = accounts.some(account => account.name === newCredit);

    if (!debitExists || !creditExists) {
        alert("Account name does not match an available account. Please check spelling.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount greater than zero!");
        return;
    }

    transaction.name = trimmedName;
    transaction.date = newDate;
    transaction.debitAccount = newDebit;
    transaction.creditAccount = newCredit;
    transaction.amount = amount;

    recalculateAccountBalances();
    saveLedgerData();
    refreshLedgerViews();

    alert("Transaction updated successfully!");
}


function deleteTransaction(transactionId) {
    const index = transactions.findIndex(item => item.id === transactionId);

    if (index === -1) {
        alert("Transaction not found!");
        return;
    }

    const transaction = transactions[index];

    const confirmed = confirm(
        'Are you sure you want to delete "' + transaction.name + '"?'
    );

    if (!confirmed) return;

    transactions.splice(index, 1);

    recalculateAccountBalances();
    saveLedgerData();
    refreshLedgerViews();

    alert("Transaction deleted successfully!");
}

function setupTransactionActions() {
    const table = document.getElementById("transactionTableBody");
    if (!table) return;

    table.addEventListener("click", function(event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const transactionId = Number(button.dataset.id);
        const action = button.dataset.action;

        if (action === "edit") {
            editTransaction(transactionId);
        } else if (action === "delete") {
            deleteTransaction(transactionId);
        }
    });
}

function setupTransactionFilters() {
    const searchInput = document.getElementById("searchTransaction");
    const dateFilter = document.getElementById("filterDate");
    const debitFilter = document.getElementById("filterDebitAccount");
    const creditFilter = document.getElementById("filterCreditAccount");
    const resetButton = document.getElementById("resetTransactionFilters");

    if (searchInput) searchInput.addEventListener("input", displayTransactions);
    if (dateFilter) dateFilter.addEventListener("change", displayTransactions);
    if (debitFilter) debitFilter.addEventListener("change", displayTransactions);
    if (creditFilter) creditFilter.addEventListener("change", displayTransactions);

    if (resetButton) {
        resetButton.addEventListener("click", function() {
            if (searchInput) searchInput.value = "";
            if (dateFilter) dateFilter.value = "";
            if (debitFilter) debitFilter.value = "";
            if (creditFilter) creditFilter.value = "";

            displayTransactions();
        });
    }
}


function updateDashboard() {
    let totalDebit = 0;
    let totalCredit = 0;

    transactions.forEach(function(transaction) {
        totalDebit += transaction.amount;
        totalCredit += transaction.amount;
    });

    document.getElementById("totalDebitDashboard").textContent =
        "₹ " + totalDebit.toFixed(2);

    document.getElementById("totalCreditDashboard").textContent =
        "₹ " + totalCredit.toFixed(2);

    document.getElementById("totalTransactionsDashboard").textContent =
        transactions.length;
}

// 16. TRIAL BALANCE AND RECONCILIATION
function updateTrialBalance() {
    const table = document.getElementById("trialBalanceBody");
    if (!table) return;

    table.innerHTML = "";

    let totalDebit = 0;
    let totalCredit = 0;

    accounts.forEach(function(account) {
        let debit = 0;
        let credit = 0;

        if (isDebitNormal(account)) {
            if (account.balance >= 0) {
                debit = account.balance;
            } else {
                credit = Math.abs(account.balance);
            }
        } else {
            if (account.balance >= 0) {
                credit = account.balance;
            } else {
                debit = Math.abs(account.balance);
            }
        }

        totalDebit += debit;
        totalCredit += credit;

        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        const debitCell = document.createElement("td");
        const creditCell = document.createElement("td");

        nameCell.textContent = account.name;
        debitCell.textContent = debit.toFixed(2);
        creditCell.textContent = credit.toFixed(2);

        row.append(nameCell, debitCell, creditCell);
        table.appendChild(row);
    });

    document.getElementById("totalDebit").textContent =
        "₹ " + totalDebit.toFixed(2);

    document.getElementById("totalCredit").textContent =
        "₹ " + totalCredit.toFixed(2);

    const difference = Math.abs(totalDebit - totalCredit);

    document.getElementById("reconciliationDebit").textContent =
        "₹ " + totalDebit.toFixed(2);

    document.getElementById("reconciliationCredit").textContent =
        "₹ " + totalCredit.toFixed(2);

    document.getElementById("reconciliationDifference").textContent =
        "₹ " + difference.toFixed(2);

    const status = document.getElementById("reconciliationStatus");

    if (status) {
        if (difference < 0.005) {
            status.textContent = "✓ Balanced – Reconciliation Successful";
            status.style.color = "green";
        } else {
            status.textContent = "✗ Not Balanced – Difference Found";
            status.style.color = "red";
        }
    }
}

// 17. REFRESH ALL LEDGER VIEWS
function refreshLedgerViews() {
    displayAccounts();
    displayTransactions();
    updateDashboard();
    updateTrialBalance();
}

// 18. INITIAL SETUP
function initializeLedger() {
    loadLedgerData();

    displayAccounts();
    updateAccountDropdowns();

    setupTransactionForm();
    setupTransactionFilters();
    setupTransactionActions();

    displayTransactions();
    updateDashboard();
    updateTrialBalance();
}

// RUN AFTER HTML LOADS
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeLedger);
} else {
    initializeLedger();
}