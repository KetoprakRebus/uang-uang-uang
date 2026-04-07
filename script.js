let transactions = JSON.parse(localStorage.getItem('finai_v3')) || [];
let initialBalance = Number(localStorage.getItem('finai_bal_v3')) || 0;

const list = document.getElementById('transaction-list');
const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const currentBalanceEl = document.getElementById('current-balance');
const chatContainer = document.getElementById('chat-container');
const aiInput = document.getElementById('ai-input');
const sendBtn = document.getElementById('send-btn');
const form = document.getElementById('finance-form');

function updateUI() {
    list.innerHTML = '';
    let incomeCount = initialBalance; 
    let expenseCount = 0;

    if (transactions.length === 0 && initialBalance === 0) {
        list.innerHTML = '<div class="p-8 text-center text-slate-500 text-xs">Belum ada aktivitas finansial.</div>';
    }

    transactions.forEach((t) => {
        const item = document.createElement('div');
        item.className = 'flex justify-between items-center p-4 hover:bg-white/[0.02] transition-all';
        item.innerHTML = `
            <div>
                <p class="font-medium text-sm text-slate-200">${t.desc}</p>
                <p class="text-[9px] text-slate-500 uppercase tracking-widest font-bold">${t.type}</p>
            </div>
            <span class="${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'} font-bold text-sm">
                ${t.type === 'income' ? '+' : '-'} Rp ${Number(t.amount).toLocaleString()}
            </span>
        `;
        list.appendChild(item);
        if (t.type === 'income') incomeCount += Number(t.amount);
        else expenseCount += Number(t.amount);
    });

    const finalBalance = incomeCount - expenseCount;

    totalIncomeEl.innerText = `Rp ${incomeCount.toLocaleString()}`;
    totalExpenseEl.innerText = `Rp ${expenseCount.toLocaleString()}`;
    currentBalanceEl.innerText = `Rp ${finalBalance.toLocaleString()}`;
    
    // UI Warning jika saldo minus
    currentBalanceEl.className = finalBalance < 0 
        ? "text-2xl font-black mt-2 tracking-tight text-rose-500" 
        : "text-2xl font-black mt-2 tracking-tight text-white";

    localStorage.setItem('finai_v3', JSON.stringify(transactions));
    localStorage.setItem('finai_bal_v3', initialBalance);
}

function addChat(text, sender = 'ai') {
    const msg = document.createElement('div');
    msg.className = sender === 'ai' ? 'ai-bubble' : 'user-bubble';
    msg.innerText = text;
    chatContainer.appendChild(msg);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function processAI(rawInput) {
    const input = rawInput.toLowerCase().trim();
    const amount = (input.replace(/[\.,]/g, '').match(/\d+/) || [0])[0];
    const cleanAmount = parseInt(amount);

    // --- FITUR HAPUS NAMA / UNDO ---
    if (input.includes('hapus') || input.includes('batal')) {
        let target = input.replace(/hapus|batal|transaksi|tadi|nama/g, '').trim().toUpperCase();
        
        if (target === "" || input.includes('tadi')) {
            const del = transactions.shift();
            addChat(`Oke, transaksi terakhir "${del.desc}" dihapus.`);
        } else {
            const idx = transactions.findIndex(t => t.desc.includes(target));
            if (idx !== -1) {
                const del = transactions.splice(idx, 1)[0];
                addChat(`Berhasil menghapus "${del.desc}" senilai Rp ${Number(del.amount).toLocaleString()}.`);
            } else { addChat(`Nama "${target}" tidak ditemukan.`); }
        }
    } 
    // --- FITUR SET SALDO ---
    else if (input.includes('uang saya') || input.includes('saldo')) {
        if (cleanAmount > 0) {
            initialBalance = cleanAmount;
            addChat(`Siap! Uangmu saat ini saya set Rp ${cleanAmount.toLocaleString()}.`);
        } else { addChat("Sebutkan nominalnya, contoh: 'Uang saya 100 ribu'"); }
    }
    // --- FITUR TAMBAH TRANSAKSI ---
    else if (cleanAmount > 0) {
        let type = 'income';
        const keyOut = ['beli', 'jajan', 'makan', 'bayar', 'keluar', 'kopi', 'bensin'];
        if (keyOut.some(k => input.includes(k))) type = 'expense';

        let desc = rawInput.replace(/[\d\.,]/g, '').replace(/tambah|input|beli|bayar|rp|sebesar/gi, '').trim().toUpperCase();
        if (!desc) desc = type === 'income' ? "PEMASUKAN" : "PENGELUARAN";

        transactions.unshift({ desc: desc, amount: cleanAmount, type: type });
        addChat(`Tercatat: ${desc} (Rp ${cleanAmount.toLocaleString()})`);
    } 
    else { addChat("Maaf, saya belum mengerti. Coba: 'Beli kopi 20000' atau 'Hapus kopi'."); }

    updateUI();
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    transactions.unshift({
        desc: document.getElementById('desc').value.toUpperCase(),
        amount: document.getElementById('amount').value,
        type: document.getElementById('type').value
    });
    form.reset();
    updateUI();
});

sendBtn.addEventListener('click', () => {
    const val = aiInput.value.trim();
    if (!val) return;
    addChat(val, 'user');
    processAI(val);
    aiInput.value = '';
});

aiInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendBtn.click(); });

function clearHistory() {
    if(confirm('Hapus semua?')) {
        transactions = []; initialBalance = 0; localStorage.clear();
        updateUI(); chatContainer.innerHTML = '';
    }
}

updateUI();