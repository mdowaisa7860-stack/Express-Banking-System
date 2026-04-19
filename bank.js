// ═══════════════════════════════════════════════════════════
//  EXPRESS BANKING SYSTEM — DATA STRUCTURES & CORE LOGIC
//  ─────────────────────────────────────────────────────────
//  Data Structures used:
//   • Linked List    → Transaction History
//   • Stack          → Undo Operation
//   • Queue          → Pending Transfers
//   • Binary Search Tree (BST) → Account Index
//   • Hash Map (Object) → O(1) Account Lookup
//  Algorithms:
//   • Merge Sort     → Sorting Accounts
//   • Binary Search  → Account Retrieval
// ═══════════════════════════════════════════════════════════

'use strict';

/* ─────────────────────────────────────────────
   1. LINKED LIST — Transaction History
───────────────────────────────────────────── */
class TxnNode {
    constructor(data) {
        this.data = data;           // { id, accNo, type, amount, balanceAfter, remark, timestamp }
        this.next = null;
    }
}

class TransactionLinkedList {
    constructor() { this.head = null; this.size = 0; }

    /** O(1) — insert at head (most recent first) */
    insertAtHead(data) {
        const node = new TxnNode(data);
        node.next = this.head;
        this.head = node;
        this.size++;
    }

    /** O(n) — traverse to array */
    toArray() {
        const arr = [];
        let cur = this.head;
        while (cur) { arr.push(cur.data); cur = cur.next; }
        return arr;
    }

    /** O(n) — delete head and return its data */
    deleteHead() {
        if (!this.head) return null;
        const data = this.head.data;
        this.head = this.head.next;
        this.size--;
        return data;
    }
}

/* ─────────────────────────────────────────────
   2. STACK — Undo Operations (LIFO)
───────────────────────────────────────────── */
class Stack {
    constructor() { this.items = []; }
    push(item) { this.items.push(item); }
    pop() { return this.items.length ? this.items.pop() : null; }
    peek() { return this.items[this.items.length - 1]; }
    isEmpty() { return this.items.length === 0; }
    get size() { return this.items.length; }
    toArray() { return [...this.items].reverse(); }  // top first
}

/* ─────────────────────────────────────────────
   3. QUEUE — Pending Transfers (FIFO)
───────────────────────────────────────────── */
class Queue {
    constructor() { this.items = []; }
    enqueue(item) { this.items.push(item); }
    dequeue() { return this.items.length ? this.items.shift() : null; }
    isEmpty() { return this.items.length === 0; }
    get size() { return this.items.length; }
    toArray() { return [...this.items]; }
}

/* ─────────────────────────────────────────────
   4. BINARY SEARCH TREE — Account Index
   (keyed by numeric part of account number)
───────────────────────────────────────────── */
class BSTNode {
    constructor(key, accNo) {
        this.key = key;    // numeric ID
        this.accNo = accNo;  // "EXP00001"
        this.left = null;
        this.right = null;
    }
}

class AccountBST {
    constructor() { this.root = null; }

    _key(accNo) { return parseInt(accNo.replace('EXP', ''), 10); }

    insert(accNo) {
        const key = this._key(accNo);
        this.root = this._insert(this.root, key, accNo);
    }

    _insert(node, key, accNo) {
        if (!node) return new BSTNode(key, accNo);
        if (key < node.key) node.left = this._insert(node.left, key, accNo);
        else if (key > node.key) node.right = this._insert(node.right, key, accNo);
        return node;
    }

    search(accNo) {
        const key = this._key(accNo);
        return this._search(this.root, key);
    }

    _search(node, key) {
        if (!node) return null;
        if (key === node.key) return node.accNo;
        return key < node.key
            ? this._search(node.left, key)
            : this._search(node.right, key);
    }

    delete(accNo) {
        const key = this._key(accNo);
        this.root = this._delete(this.root, key);
    }

    _delete(node, key) {
        if (!node) return null;
        if (key < node.key) node.left = this._delete(node.left, key);
        else if (key > node.key) node.right = this._delete(node.right, key);
        else {
            if (!node.left) return node.right;
            if (!node.right) return node.left;
            let succ = node.right;
            while (succ.left) succ = succ.left;
            node.key = succ.key;
            node.accNo = succ.accNo;
            node.right = this._delete(node.right, succ.key);
        }
        return node;
    }

    /** In-order traversal for sorted display */
    inOrder() {
        const result = [];
        const traverse = (n) => { if (!n) return; traverse(n.left); result.push(n.accNo); traverse(n.right); };
        traverse(this.root);
        return result;
    }

    toVisualJSON() { return this.root; }
}

/* ─────────────────────────────────────────────
   5. MERGE SORT — Sort Accounts
───────────────────────────────────────────── */
function mergeSort(arr, compareFn) {
    if (arr.length <= 1) return arr;
    const mid = Math.floor(arr.length / 2);
    const left = mergeSort(arr.slice(0, mid), compareFn);
    const right = mergeSort(arr.slice(mid), compareFn);
    return merge(left, right, compareFn);
}

function merge(l, r, cmp) {
    const result = [];
    let i = 0, j = 0;
    while (i < l.length && j < r.length) {
        if (cmp(l[i], r[j]) <= 0) result.push(l[i++]);
        else result.push(r[j++]);
    }
    return result.concat(l.slice(i)).concat(r.slice(j));
}

/* ─────────────────────────────────────────────
   6. ACCOUNT COUNTER (auto-increment)
───────────────────────────────────────────── */
let accountCounter = 1;

function generateAccNo() {
    return 'EXP' + String(accountCounter++).padStart(5, '0');
}

/* ─────────────────────────────────────────────
   7. BANK STATE — Hash Map + BST + LL + Stack + Queue
───────────────────────────────────────────── */
const Bank = {
    /** Hash Map: accNo → account object  O(1) lookup */
    accounts: {},

    /** BST for account index */
    bst: new AccountBST(),

    /** Linked List: all transactions */
    txnList: new TransactionLinkedList(),

    /** Stack: undo operations */
    undoStack: new Stack(),

    /** Queue: pending transfers */
    transferQueue: new Queue(),

    /** Stats */
    totalTransfers: 0,
    txnIdCounter: 1,

    /* ── Account Operations ── */

    createAccount({ name, type, balance, mobile, email, city }) {
        if (!name || !type || balance < 500) return { ok: false, msg: 'Name, type and minimum ₹500 deposit required.' };
        if (!/^\d{10}$/.test(mobile)) return { ok: false, msg: 'Mobile must be exactly 10 digits.' };

        const accNo = generateAccNo();
        const account = {
            accNo, name, type, balance: parseFloat(balance),
            mobile, email, city, status: 'Active',
            createdAt: new Date().toLocaleString('en-IN')
        };

        this.accounts[accNo] = account;
        this.bst.insert(accNo);

        // Record opening deposit as first transaction
        this._recordTxn({ accNo, type: 'Deposit', amount: parseFloat(balance), balanceAfter: parseFloat(balance), remark: 'Account Opening Deposit' });
        addNotification(`New account ${accNo} created for ${name}.`);
        return { ok: true, msg: `Account ${accNo} created successfully!`, accNo };
    },

    getAccount(accNo) {
        return this.accounts[accNo.toUpperCase().trim()] || null;
    },

    deposit(accNo, amount, remark = 'Cash Deposit') {
        const acc = this.getAccount(accNo);
        if (!acc) return { ok: false, msg: 'Account not found.' };
        if (acc.status !== 'Active') return { ok: false, msg: 'Account is closed.' };
        if (amount <= 0) return { ok: false, msg: 'Amount must be positive.' };

        const prev = acc.balance;
        acc.balance += amount;

        const txn = this._recordTxn({ accNo, type: 'Deposit', amount, balanceAfter: acc.balance, remark });
        this.undoStack.push({ action: 'deposit', accNo, amount, txnId: txn.id, prev });
        return { ok: true, msg: `₹${fmt(amount)} deposited. New Balance: ₹${fmt(acc.balance)}` };
    },

    withdraw(accNo, amount, remark = 'Cash Withdrawal') {
        const acc = this.getAccount(accNo);
        if (!acc) return { ok: false, msg: 'Account not found.' };
        if (acc.status !== 'Active') return { ok: false, msg: 'Account is closed.' };
        if (amount <= 0) return { ok: false, msg: 'Amount must be positive.' };
        if (amount > acc.balance) return { ok: false, msg: `Insufficient balance. Available: ₹${fmt(acc.balance)}` };

        const prev = acc.balance;
        acc.balance -= amount;

        const txn = this._recordTxn({ accNo, type: 'Withdrawal', amount: -amount, balanceAfter: acc.balance, remark });
        this.undoStack.push({ action: 'withdraw', accNo, amount, txnId: txn.id, prev });
        return { ok: true, msg: `₹${fmt(amount)} withdrawn. New Balance: ₹${fmt(acc.balance)}` };
    },

    transferDirect(fromAccNo, toAccNo, amount, remark = 'Fund Transfer') {
        const from = this.getAccount(fromAccNo);
        const to = this.getAccount(toAccNo);
        if (!from) return { ok: false, msg: 'Source account not found.' };
        if (!to) return { ok: false, msg: 'Destination account not found.' };
        if (from.status !== 'Active') return { ok: false, msg: 'Source account is closed.' };
        if (to.status !== 'Active') return { ok: false, msg: 'Destination account is closed.' };
        if (fromAccNo === toAccNo) return { ok: false, msg: 'Cannot transfer to same account.' };
        if (amount <= 0) return { ok: false, msg: 'Amount must be positive.' };
        if (amount > from.balance) return { ok: false, msg: `Insufficient balance. Available: ₹${fmt(from.balance)}` };

        const prevFrom = from.balance;
        const prevTo = to.balance;

        from.balance -= amount;
        to.balance += amount;

        const note = remark || 'Fund Transfer';
        this._recordTxn({ accNo: fromAccNo, type: 'Transfer', amount: -amount, balanceAfter: from.balance, remark: `${note} → ${toAccNo}` });
        this._recordTxn({ accNo: toAccNo, type: 'Transfer', amount, balanceAfter: to.balance, remark: `${note} ← ${fromAccNo}` });
        this.undoStack.push({ action: 'transfer', fromAccNo, toAccNo, amount, prevFrom, prevTo });
        this.totalTransfers++;

        addNotification(`₹${fmt(amount)} transferred from ${fromAccNo} to ${toAccNo}.`);
        return { ok: true, msg: `Transfer of ₹${fmt(amount)} completed!` };
    },

    enqueueTransfer(fromAccNo, toAccNo, amount, remark) {
        const from = this.getAccount(fromAccNo);
        const to = this.getAccount(toAccNo);
        if (!from) return { ok: false, msg: 'Source account not found.' };
        if (!to) return { ok: false, msg: 'Destination account not found.' };
        this.transferQueue.enqueue({ fromAccNo, toAccNo, amount: parseFloat(amount), remark });
        return { ok: true, msg: 'Transfer queued successfully.' };
    },

    processNextInQueue() {
        if (this.transferQueue.isEmpty()) return { ok: false, msg: 'Queue is empty.' };
        const job = this.transferQueue.dequeue();
        return this.transferDirect(job.fromAccNo, job.toAccNo, job.amount, job.remark || 'Queued Transfer');
    },

    undoLast() {
        if (this.undoStack.isEmpty()) return { ok: false, msg: 'Nothing to undo.' };
        const last = this.undoStack.pop();

        if (last.action === 'deposit') {
            const acc = this.getAccount(last.accNo);
            if (acc) { acc.balance = last.prev; this._removeTxn(last.txnId); }
            return { ok: true, msg: `Undo: Deposit of ₹${fmt(last.amount)} reversed.` };
        }

        if (last.action === 'withdraw') {
            const acc = this.getAccount(last.accNo);
            if (acc) { acc.balance = last.prev; this._removeTxn(last.txnId); }
            return { ok: true, msg: `Undo: Withdrawal of ₹${fmt(last.amount)} reversed.` };
        }

        if (last.action === 'transfer') {
            const from = this.getAccount(last.fromAccNo);
            const to = this.getAccount(last.toAccNo);
            if (from) from.balance = last.prevFrom;
            if (to) to.balance = last.prevTo;
            this.totalTransfers = Math.max(0, this.totalTransfers - 1);
            return { ok: true, msg: `Undo: Transfer of ₹${fmt(last.amount)} reversed.` };
        }

        return { ok: false, msg: 'Unknown undo action.' };
    },

    closeAccount(accNo) {
        const acc = this.getAccount(accNo);
        if (!acc) return { ok: false, msg: 'Account not found.' };
        if (acc.status === 'Closed') return { ok: false, msg: 'Account already closed.' };
        acc.status = 'Closed';
        this.bst.delete(accNo);
        addNotification(`Account ${accNo} has been closed.`);
        return { ok: true, msg: `Account ${accNo} closed successfully.` };
    },

    /* ── Internals ── */

    _recordTxn({ accNo, type, amount, balanceAfter, remark }) {
        const txn = {
            id: this.txnIdCounter++,
            accNo,
            type,
            amount,
            balanceAfter,
            remark: remark || '',
            timestamp: new Date().toLocaleString('en-IN')
        };
        this.txnList.insertAtHead(txn);
        return txn;
    },

    _removeTxn(id) {
        // Remove specific txn node from linked list
        if (!this.txnList.head) return;
        if (this.txnList.head.data.id === id) { this.txnList.deleteHead(); return; }
        let cur = this.txnList.head;
        while (cur.next) {
            if (cur.next.data.id === id) { cur.next = cur.next.next; this.txnList.size--; return; }
            cur = cur.next;
        }
    },

    getAllAccountsArray() {
        return Object.values(this.accounts);
    },

    getTotalBalance() {
        return Object.values(this.accounts).reduce((s, a) => s + (a.status === 'Active' ? a.balance : 0), 0);
    }
};

/* ─────────────────────────────────────────────
   8. HELPER: Format currency
───────────────────────────────────────────── */
function fmt(n) {
    return Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

/* ─────────────────────────────────────────────
   9. NOTIFICATIONS (stored in array)
───────────────────────────────────────────── */
let notifications = [];
function addNotification(msg) {
    notifications.unshift({ msg, time: new Date().toLocaleTimeString('en-IN') });
    if (notifications.length > 20) notifications.pop();
    refreshNotifBadge();
}
function refreshNotifBadge() {
    const badge = document.getElementById('notif-badge');
    if (badge) badge.textContent = notifications.length;
}

/* ─────────────────────────────────────────────
   10. SEED DATA — Pre-loaded example accounts
───────────────────────────────────────────── */
function seedData() {
    Bank.createAccount({ name: 'Owais Khan', type: 'Savings', balance: 85000, mobile: '9876543210', email: 'owais@example.com', city: 'Mumbai' });
    Bank.createAccount({ name: 'Priya Sharma', type: 'Current', balance: 42500, mobile: '9123456789', email: 'priya@example.com', city: 'Delhi' });
    Bank.createAccount({ name: 'Rahul Mehta', type: 'Savings', balance: 15000, mobile: '9988776655', email: 'rahul@example.com', city: 'Pune' });
    Bank.createAccount({ name: 'Sneha Patel', type: 'Fixed Deposit', balance: 100000, mobile: '8877665544', email: 'sneha@example.com', city: 'Ahmedabad' });
    Bank.createAccount({ name: 'Arjun Verma', type: 'Savings', balance: 22000, mobile: '7766554433', email: 'arjun@example.com', city: 'Bangalore' });

    // Example transactions
    Bank.deposit('EXP00001', 5000, 'Salary');
    Bank.withdraw('EXP00002', 2000, 'Online Shopping');
    Bank.transferDirect('EXP00001', 'EXP00003', 3000, 'Rent Split');
    Bank.deposit('EXP00003', 8000, 'Freelance Payment');
    Bank.withdraw('EXP00004', 5000, 'Emergency Withdraw');

    // Example queued transfer
    Bank.enqueueTransfer('EXP00002', 'EXP00005', 1500, 'Gift');
}
