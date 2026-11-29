
/* =========================================
   CORE LEDGER SIMULATOR
   Complete JavaScript
========================================= */

"use strict";

/* ---------- STORAGE ---------- */

const STORAGE_KEY = "coreLedgerSimulatorData";

let accounts = [];
let transactions = [];

let profile = {
    name: "Core Ledger User",
    business: "Core Ledger Simulator"
};

let accountCounter = 1;
let transactionCounter = 1;

/* ---------- HELPERS ---------- */

const $ = id => document.getElementById(id);

function money(value) {
    return "₹ " + Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function number(value) {
    return Number(value) || 0;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function today() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/* ---------- PROFILE AVATAR INITIALS ---------- */

function updateProfileAvatar() {
    const avatar = document.querySelector(".avatar");

    if (!avatar) return;

    const name = profile.name || "Core Ledger User";

    const initials = name
        .trim()
        .split(/\s+/)
        .filter(word => word.length > 0)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join("");

    avatar.textContent = initials || "CL";
}

/* ---------- SAVE DATA ---------- */

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
        accounts,
        transactions,
        profile,
        accountCounter,
        transactionCounter
    }));
}

/* ---------- LOAD DATA ---------- */

function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
        createDefaultAccounts();
        saveData();
        return;
    }

    try {
        const data = JSON.parse(saved);

        accounts = Array.isArray(data.accounts)
            ? data.accounts
            : [];

        transactions = Array.isArray(data.transactions)
            ? data.transactions
            : [];

        profile = data.profile || profile;

        accountCounter = data.accountCounter || accounts.length + 1;
        transactionCounter = data.transactionCounter || transactions.length + 1;

    } catch (error) {
        console.error("Unable to load saved data:", error);

        accounts = [];
        transactions = [];

        createDefaultAccounts();
        saveData();
    }
}

/* ---------- DEFAULT ACCOUNTS ---------- */

function createDefaultAccounts() {
    accounts = [
        {
            id: "A1",
            name: "Cash",
            type: "Asset",
            openingBalance: 0,
            openingSide: "debit"
        },
        {
            id: "A2",
            name: "Bank",
            type: "Asset",
            openingBalance: 0,
            openingSide: "debit"
        },
        {
            id: "A3",
            name: "Capital",
            type: "Capital",
            openingBalance: 0,
            openingSide: "credit"
        },
        {
            id: "A4",
            name: "Sales",
            type: "Income",
            openingBalance: 0,
            openingSide: "credit"
        },
        {
            id: "A5",
            name: "Expenses",
            type: "Expense",
            openingBalance: 0,
            openingSide: "debit"
        }
    ];

    accountCounter = 6;
}

/* ---------- ACCOUNT BALANCE ---------- */

function getAccountNetBalance(accountId) {
    const account = accounts.find(a => a.id === accountId);

    if (!account) return 0;

    let balance = number(account.openingBalance);

    if (account.openingSide === "credit") {
        balance = -balance;
    }

    transactions.forEach(transaction => {
        const amount = number(transaction.amount);

        if (transaction.debitAccount === accountId) {
            balance += amount;
        }

        if (transaction.creditAccount === accountId) {
            balance -= amount;
        }
    });

    return balance;
}

function getAccountDebitTotal(accountId) {
    const account = accounts.find(a => a.id === accountId);

    let total = account && account.openingSide === "debit"
        ? number(account.openingBalance)
        : 0;

    transactions.forEach(transaction => {
        if (transaction.debitAccount === accountId) {
            total += number(transaction.amount);
        }
    });

    return total;
}

function getAccountCreditTotal(accountId) {
    const account = accounts.find(a => a.id === accountId);

    let total = account && account.openingSide === "credit"
        ? number(account.openingBalance)
        : 0;

    transactions.forEach(transaction => {
        if (transaction.creditAccount === accountId) {
            total += number(transaction.amount);
        }
    });

    return total;
}

function getAccountBalanceText(accountId) {
    const balance = getAccountNetBalance(accountId);

    if (balance >= 0) {
        return money(balance) + " Dr";
    }

    return money(Math.abs(balance)) + " Cr";
}

/* ---------- NAVIGATION ---------- */

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const page = $("page-" + pageName);

    if (page) {
        page.classList.add("active");
    }

    document.querySelectorAll("#nav button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    if (pageName === "ledger") {
        renderLedger();
    }

    if (pageName === "trial") {
        renderTrialBalance();
    }

    if (pageName === "inquiry") {
        renderBalanceInquiry();
    }
}

$("nav").addEventListener("click", function(event) {
    const button = event.target.closest("button[data-page]");

    if (!button) return;

    showPage(button.dataset.page);
});

$("topBalance").addEventListener("click", function() {
    showPage("inquiry");
});

/* ---------- ACCOUNT FORM ---------- */

$("accountForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const id = $("accountEditId").value;
    const name = $("accountName").value.trim();
    const type = $("accountType").value;
    const openingBalance = number($("openingBalance").value);
    const openingSide = $("openingSide").value;

    if (!name || !type) {
        alert("Please enter account name and type.");
        return;
    }

    if (openingBalance < 0) {
        alert("Opening balance cannot be negative.");
        return;
    }

    const duplicate = accounts.some(account =>
        account.name.toLowerCase() === name.toLowerCase() &&
        account.id !== id
    );

    if (duplicate) {
        alert("Account with this name already exists.");
        return;
    }

    if (id) {
        const account = accounts.find(a => a.id === id);

        if (!account) return;

        account.name = name;
        account.type = type;
        account.openingBalance = openingBalance;
        account.openingSide = openingSide;

    } else {
        accounts.push({
            id: "A" + accountCounter++,
            name,
            type,
            openingBalance,
            openingSide
        });
    }

    saveData();
    resetAccountForm();
    renderAll();

    alert(id ? "Account updated successfully!" : "Account added successfully!");
});

function editAccount(id) {
    const account = accounts.find(a => a.id === id);

    if (!account) return;

    $("accountEditId").value = account.id;
    $("accountName").value = account.name;
    $("accountType").value = account.type;
    $("openingBalance").value = account.openingBalance;
    $("openingSide").value = account.openingSide || "debit";

    $("accountFormTitle").textContent = "Edit Account";
    $("accountSubmit").textContent = "Update Account";
    $("cancelAccount").hidden = false;

    showPage("accounts");
}

function deleteAccount(id) {
    const account = accounts.find(a => a.id === id);

    if (!account) return;

    const used = transactions.some(transaction =>
        transaction.debitAccount === id ||
        transaction.creditAccount === id
    );

    if (used) {
        alert("This account is used in transactions. Delete those transactions first.");
        return;
    }

    if (!confirm(`Delete account "${account.name}"?`)) {
        return;
    }

    accounts = accounts.filter(a => a.id !== id);

    saveData();
    renderAll();
}

function resetAccountForm() {
    $("accountForm").reset();

    $("accountEditId").value = "";
    $("openingBalance").value = "0";
    $("openingSide").value = "debit";

    $("accountFormTitle").textContent = "Add Account";
    $("accountSubmit").textContent = "Add Account";
    $("cancelAccount").hidden = true;
}

$("cancelAccount").addEventListener("click", resetAccountForm);

/* ---------- ACCOUNT TABLE ---------- */

function renderAccounts() {
    const body = $("accountTableBody");

    if (!accounts.length) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">No accounts found.</td>
            </tr>`;
        return;
    }

    body.innerHTML = accounts.map(account => {
        const balance = getAccountNetBalance(account.id);
        const side = balance >= 0 ? "Debit" : "Credit";

        return `
        <tr>
            <td>
                <strong>${escapeHTML(account.name)}</strong>
            </td>
            <td>${escapeHTML(account.type)}</td>
            <td class="num">${money(Math.abs(balance))}</td>
            <td>${side}</td>
            <td>
                <button class="small secondary"
                    onclick="editAccount('${account.id}')">
                    Edit
                </button>

                <button class="small danger"
                    onclick="deleteAccount('${account.id}')">
                    Delete
                </button>
            </td>
        </tr>`;
    }).join("");
}

/* ---------- ACCOUNT DROPDOWNS ---------- */

function populateAccountDropdowns() {
    const options = accounts.map(account => `
        <option value="${account.id}">
            ${escapeHTML(account.name)}
        </option>
    `).join("");

    const accountSelects = [
        "debitAccount",
        "creditAccount",
        "filterDebitAccount",
        "filterCreditAccount",
        "ledgerAccountSelect",
        "inquiryAccountSelect"
    ];

    accountSelects.forEach(id => {
        const select = $(id);

        if (!select) return;

        const oldValue = select.value;

        if (
            id === "filterDebitAccount" ||
            id === "filterCreditAccount"
        ) {
            select.innerHTML =
                `<option value="">All Accounts</option>` + options;
        } else {
            select.innerHTML =
                `<option value="">Select Account</option>` + options;
        }

        if ([...select.options].some(option => option.value === oldValue)) {
            select.value = oldValue;
        }
    });

    updateCreditDebitDropdowns();
}

function updateCreditDebitDropdowns() {
    const debit = $("debitAccount").value;
    const creditSelect = $("creditAccount");

    [...creditSelect.options].forEach(option => {
        option.disabled =
            option.value !== "" && option.value === debit;
    });

    if (creditSelect.value === debit) {
        creditSelect.value = "";
    }
}

$("debitAccount").addEventListener(
    "change",
    updateCreditDebitDropdowns
);

/* ---------- TRANSACTION FORM ---------- */

$("transactionForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const id = $("transactionEditId").value;
    const name = $("transactionName").value.trim();
    const date = $("transactionDate").value;
    const amount = number($("transactionAmount").value);
    const debitAccount = $("debitAccount").value;
    const creditAccount = $("creditAccount").value;

    if (!name || !date || !debitAccount || !creditAccount) {
        alert("Please fill all transaction details.");
        return;
    }

    if (debitAccount === creditAccount) {
        alert("Debit and Credit accounts must be different.");
        return;
    }

    if (amount <= 0) {
        alert("Amount must be greater than zero.");
        return;
    }

    if (id) {
        const transaction = transactions.find(t => t.id === id);

        if (!transaction) return;

        transaction.name = name;
        transaction.date = date;
        transaction.amount = amount;
        transaction.debitAccount = debitAccount;
        transaction.creditAccount = creditAccount;

    } else {
        transactions.push({
            id: "T" + transactionCounter++,
            name,
            date,
            amount,
            debitAccount,
            creditAccount
        });
    }

    saveData();
    resetTransactionForm();
    renderAll();

    alert(id ? "Transaction updated successfully!" : "Transaction posted successfully!");
});

function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);

    if (!transaction) return;

    $("transactionEditId").value = transaction.id;
    $("transactionName").value = transaction.name;
    $("transactionDate").value = transaction.date;
    $("transactionAmount").value = transaction.amount;
    $("debitAccount").value = transaction.debitAccount;
    $("creditAccount").value = transaction.creditAccount;

    updateCreditDebitDropdowns();

    $("transactionFormTitle").textContent = "Edit Transaction";
    $("transactionSubmit").textContent = "Update Transaction";
    $("cancelTransaction").hidden = false;

    showPage("transactions");
}

function deleteTransaction(id) {
    const transaction = transactions.find(t => t.id === id);

    if (!transaction) return;

    if (!confirm(`Delete transaction "${transaction.name}"?`)) {
        return;
    }

    transactions = transactions.filter(t => t.id !== id);

    saveData();
    renderAll();
}

function resetTransactionForm() {
    $("transactionForm").reset();

    $("transactionEditId").value = "";
    $("transactionDate").value = today();

    $("transactionFormTitle").textContent = "Add New Transaction";
    $("transactionSubmit").textContent = "Post Transaction";
    $("cancelTransaction").hidden = true;

    updateCreditDebitDropdowns();
}

$("cancelTransaction").addEventListener(
    "click",
    resetTransactionForm
);

/* ---------- TRANSACTION TABLE ---------- */

function getAccountName(id) {
    const account = accounts.find(a => a.id === id);

    return account ? account.name : "Unknown Account";
}

function renderTransactions() {
    const body = $("transactionTableBody");

    const search = $("searchTransaction").value.toLowerCase().trim();
    const dateFilter = $("filterDate").value;
    const debitFilter = $("filterDebitAccount").value;
    const creditFilter = $("filterCreditAccount").value;

    const filtered = [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .filter(transaction => {
            const text = [
                transaction.name,
                transaction.id,
                getAccountName(transaction.debitAccount),
                getAccountName(transaction.creditAccount)
            ].join(" ").toLowerCase();

            return (
                (!search || text.includes(search)) &&
                (!dateFilter || transaction.date === dateFilter) &&
                (!debitFilter || transaction.debitAccount === debitFilter) &&
                (!creditFilter || transaction.creditAccount === creditFilter)
            );
        });

    if (!filtered.length) {
        body.innerHTML = `
            <tr>
                <td colspan="6" class="empty">No transactions found.</td>
            </tr>`;
        return;
    }

    body.innerHTML = filtered.map(transaction => `
        <tr>
            <td>${escapeHTML(transaction.date)}</td>
            <td>
                <strong>${escapeHTML(transaction.name)}</strong>
                <br>
                <small>${escapeHTML(transaction.id)}</small>
            </td>
            <td>${escapeHTML(getAccountName(transaction.debitAccount))}</td>
            <td>${escapeHTML(getAccountName(transaction.creditAccount))}</td>
            <td class="num">${money(transaction.amount)}</td>
            <td>
                <button class="small secondary"
                    onclick="editTransaction('${transaction.id}')">
                    Edit
                </button>

                <button class="small danger"
                    onclick="deleteTransaction('${transaction.id}')">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

[
    "searchTransaction",
    "filterDate",
    "filterDebitAccount",
    "filterCreditAccount"
].forEach(id => {
    $(id).addEventListener("input", renderTransactions);
    $(id).addEventListener("change", renderTransactions);
});

$("resetFilters").addEventListener("click", function() {
    $("searchTransaction").value = "";
    $("filterDate").value = "";
    $("filterDebitAccount").value = "";
    $("filterCreditAccount").value = "";

    renderTransactions();
});

/* ---------- DASHBOARD ---------- */

function renderDashboard() {
    const totalDebit = transactions.reduce(
        (sum, transaction) => sum + number(transaction.amount),
        0
    );

    const totalCredit = totalDebit;

    $("totalDebitDashboard").textContent = money(totalDebit);
    $("totalCreditDashboard").textContent = money(totalCredit);
    $("totalTransactionsDashboard").textContent = transactions.length;
    $("totalAccountsDashboard").textContent = accounts.length;

    const body = $("recentTransactionsBody");

    const recent = [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6);

    if (!recent.length) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    No transactions yet. Add your first transaction.
                </td>
            </tr>`;
        return;
    }

    body.innerHTML = recent.map(transaction => `
        <tr>
            <td>${escapeHTML(transaction.date)}</td>
            <td>${escapeHTML(transaction.name)}</td>
            <td>${escapeHTML(getAccountName(transaction.debitAccount))}</td>
            <td>${escapeHTML(getAccountName(transaction.creditAccount))}</td>
            <td class="num">${money(transaction.amount)}</td>
        </tr>
    `).join("");
}

/* ---------- TRIAL BALANCE ---------- */

function renderTrialBalance() {
    const body = $("trialBalanceBody");

    let totalDebit = 0;
    let totalCredit = 0;

    if (!accounts.length) {
        body.innerHTML = `
            <tr>
                <td colspan="3" class="empty">No accounts available.</td>
            </tr>`;
    } else {
        body.innerHTML = accounts.map(account => {
            const balance = getAccountNetBalance(account.id);

            const debit = balance > 0 ? balance : 0;
            const credit = balance < 0 ? Math.abs(balance) : 0;

            totalDebit += debit;
            totalCredit += credit;

            return `
            <tr>
                <td>${escapeHTML(account.name)}</td>
                <td class="num">${debit ? money(debit) : "—"}</td>
                <td class="num">${credit ? money(credit) : "—"}</td>
            </tr>`;
        }).join("");
    }

    const difference = totalDebit - totalCredit;

    $("totalDebit").textContent = money(totalDebit);
    $("totalCredit").textContent = money(totalCredit);

    $("reconciliationDebit").textContent = money(totalDebit);
    $("reconciliationCredit").textContent = money(totalCredit);
    $("reconciliationDifference").textContent = money(Math.abs(difference));

    const status = $("reconciliationStatus");

    if (Math.abs(difference) < 0.005) {
        status.className = "good";
        status.textContent =
            "✓ Trial Balance is balanced. Debit and Credit totals are equal.";
    } else {
        status.className = "bad";
        status.textContent =
            "⚠ Trial Balance is not balanced. Difference: " +
            money(Math.abs(difference));
    }
}

/* ---------- GENERAL LEDGER ---------- */

function renderLedger() {
    const accountId = $("ledgerAccountSelect").value;
    const body = $("ledgerTableBody");

    if (!accountId) {
        $("ledgerAccountTitle").textContent = "Select an account";

        body.innerHTML = `
            <tr>
                <td colspan="6" class="empty">
                    Choose an account to view its ledger.
                </td>
            </tr>`;
        return;
    }

    const account = accounts.find(a => a.id === accountId);

    if (!account) return;

    $("ledgerAccountTitle").textContent =
        account.name + " — General Ledger";

    let runningBalance = number(account.openingBalance);

    if (account.openingSide === "credit") {
        runningBalance = -runningBalance;
    }

    const rows = [{
        date: "Opening",
        name: "Opening Balance",
        entry: account.openingSide === "credit" ? "Credit" : "Debit",
        debit: account.openingSide === "debit"
            ? number(account.openingBalance)
            : 0,
        credit: account.openingSide === "credit"
            ? number(account.openingBalance)
            : 0,
        balance: runningBalance
    }];

    const entries = transactions
        .filter(t =>
            t.debitAccount === accountId ||
            t.creditAccount === accountId
        )
        .sort((a, b) => a.date.localeCompare(b.date));

    entries.forEach(transaction => {
        const isDebit = transaction.debitAccount === accountId;
        const amount = number(transaction.amount);

        runningBalance += isDebit ? amount : -amount;

        rows.push({
            date: transaction.date,
            name: transaction.name,
            entry: isDebit ? "Debit" : "Credit",
            debit: isDebit ? amount : 0,
            credit: isDebit ? 0 : amount,
            balance: runningBalance
        });
    });

    body.innerHTML = rows.map(row => `
        <tr>
            <td>${escapeHTML(row.date)}</td>
            <td>${escapeHTML(row.name)}</td>
            <td>${row.entry}</td>
            <td class="num">${row.debit ? money(row.debit) : "—"}</td>
            <td class="num">${row.credit ? money(row.credit) : "—"}</td>
            <td class="num">
                ${money(Math.abs(row.balance))}
                ${row.balance >= 0 ? "Dr" : "Cr"}
            </td>
        </tr>
    `).join("");
}

$("ledgerAccountSelect").addEventListener("change", renderLedger);

/* ---------- BALANCE INQUIRY ---------- */

function renderBalanceInquiry() {
    const accountId = $("inquiryAccountSelect").value;

    const account = accounts.find(a => a.id === accountId);

    if (!account) {
        $("inquiryType").textContent = "—";
        $("inquiryDebit").textContent = money(0);
        $("inquiryCredit").textContent = money(0);
        $("inquiryBalance").textContent = money(0);

        $("inquiryTableBody").innerHTML = `
            <tr>
                <td colspan="5" class="empty">Select an account.</td>
            </tr>`;
        return;
    }

    const debit = getAccountDebitTotal(accountId);
    const credit = getAccountCreditTotal(accountId);
    const balance = getAccountNetBalance(accountId);

    $("inquiryType").textContent = account.type;
    $("inquiryDebit").textContent = money(debit);
    $("inquiryCredit").textContent = money(credit);

    $("inquiryBalance").textContent =
        money(Math.abs(balance)) +
        (balance >= 0 ? " Dr" : " Cr");

    const body = $("inquiryTableBody");

    const rows = transactions
        .filter(t =>
            t.debitAccount === accountId ||
            t.creditAccount === accountId
        )
        .sort((a, b) => a.date.localeCompare(b.date));

    if (!rows.length) {
        body.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    No transactions for this account.
                </td>
            </tr>`;
        return;
    }

    body.innerHTML = rows.map(transaction => {
        const isDebit = transaction.debitAccount === accountId;

        return `
        <tr>
            <td>${escapeHTML(transaction.date)}</td>
            <td>${escapeHTML(transaction.name)}</td>
            <td>${isDebit ? "Debit" : "Credit"}</td>
            <td class="num">
                ${isDebit ? money(transaction.amount) : "—"}
            </td>
            <td class="num">
                ${!isDebit ? money(transaction.amount) : "—"}
            </td>
        </tr>`;
    }).join("");
}

$("inquiryAccountSelect").addEventListener(
    "change",
    renderBalanceInquiry
);

/* ---------- PROFILE ---------- */

$("profileForm").addEventListener("submit", function(event) {
    event.preventDefault();

    profile.name =
        $("profileName").value.trim() || "Core Ledger User";

    profile.business =
        $("businessName").value.trim() || "Core Ledger Simulator";

    $("topProfileName").textContent = profile.name;

    // Update avatar initials immediately
    updateProfileAvatar();

    saveData();

    alert("Profile saved successfully!");
});

function renderProfile() {
    $("profileName").value =
        profile.name || "Core Ledger User";

    $("businessName").value =
        profile.business || "Core Ledger Simulator";

    $("topProfileName").textContent =
        profile.name || "Core Ledger User";

    // Automatically show initials from profile name
    updateProfileAvatar();
}

/* ---------- CSV EXPORT ---------- */

function exportCSV() {
    const header = [
        "Transaction ID",
        "Date",
        "Description",
        "Debit Account",
        "Credit Account",
        "Amount"
    ];

    const rows = transactions.map(transaction => [
        transaction.id,
        transaction.date,
        transaction.name,
        getAccountName(transaction.debitAccount),
        getAccountName(transaction.creditAccount),
        transaction.amount
    ]);

    const csv = [header, ...rows]
        .map(row => row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(","))
        .join("\r\n");

    downloadFile(
        csv,
        "core-ledger-transactions.csv",
        "text/csv"
    );
}

$("exportCSV").addEventListener("click", exportCSV);

/* ---------- JSON BACKUP ---------- */

function downloadBackup() {
    const data = {
        accounts,
        transactions,
        profile,
        accountCounter,
        transactionCounter,
        backupDate: new Date().toISOString()
    };

    downloadFile(
        JSON.stringify(data, null, 2),
        "core-ledger-backup.json",
        "application/json"
    );
}

$("downloadBackup").addEventListener("click", downloadBackup);
$("backup").addEventListener("click", downloadBackup);

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

/* ---------- RESTORE BACKUP ---------- */

$("restore").addEventListener("click", function() {
    $("restoreFile").click();
});

$("restoreFile").addEventListener("change", function(event) {
    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function() {
        try {
            const data = JSON.parse(reader.result);

            if (
                !Array.isArray(data.accounts) ||
                !Array.isArray(data.transactions)
            ) {
                alert("Invalid backup file.");
                return;
            }

            if (!confirm(
                "Restore backup? Current ledger data will be replaced."
            )) {
                return;
            }

            accounts = data.accounts;
            transactions = data.transactions;
            profile = data.profile || profile;

            accountCounter =
                data.accountCounter || accounts.length + 1;

            transactionCounter =
                data.transactionCounter || transactions.length + 1;

            saveData();
            renderAll();

            alert("Backup restored successfully!");

        } catch (error) {
            alert(
                "Unable to restore backup. Please select a valid JSON file."
            );
        }
    };

    reader.readAsText(file);

    event.target.value = "";
});

/* ---------- CLEAR DATA ---------- */

$("clearData").addEventListener("click", function() {
    const confirmed = confirm(
        "Are you sure you want to clear all accounts and transactions?"
    );

    if (!confirmed) return;

    const secondConfirm = confirm(
        "This action cannot be undone unless you have a backup. Continue?"
    );

    if (!secondConfirm) return;

    accounts = [];
    transactions = [];

    accountCounter = 1;
    transactionCounter = 1;

    createDefaultAccounts();

    saveData();
    renderAll();

    alert("Ledger data has been reset.");
});

/* ---------- RENDER ALL ---------- */

function renderAll() {
    populateAccountDropdowns();

    renderAccounts();
    renderTransactions();
    renderDashboard();
    renderTrialBalance();
    renderLedger();
    renderBalanceInquiry();
    renderProfile();
}

/* ---------- INITIALIZE ---------- */

function initializeApp() {
    loadData();

    $("transactionDate").value = today();

    renderAll();

    console.log("Core Ledger Simulator loaded successfully.");
}

initializeApp();
