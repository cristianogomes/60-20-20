// Configurações
const SALARIO = 11000;
const REGRAS = { "Essencial": 0.6, "Lazer": 0.2, "Investimento": 0.2 };

// Estado
let dataFoco = new Date(); // Mês sendo visualizado
let transacoes = JSON.parse(localStorage.getItem('db_finance_poc')) || [];

// Elementos
const form = document.getElementById('gastoForm');
const listaDoc = document.getElementById('listaTransacoes');
const dashDoc = document.getElementById('dashboard');
const mesDisplay = document.getElementById('mesDisplay');

function mudarMes(delta) {
    dataFoco.setMonth(dataFoco.getMonth() + delta);
    render();
}

function toggleCampos(tipo) {
    const p = document.getElementById('containerParcelas');
    p.classList.toggle('hidden', tipo !== 'parcelado');
}

function limparTudo() {
    if(confirm("Apagar todos os dados permanentemente?")) {
        transacoes = [];
        localStorage.removeItem('db_finance_poc');
        render();
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const dados = {
        id: Date.now(),
        desc: document.getElementById('desc').value,
        valor: parseFloat(document.getElementById('valor').value),
        cat: document.getElementById('categoria').value,
        cartao: document.getElementById('cartao').value,
        tipo: document.getElementById('tipoLancamento').value,
        parcelas: parseInt(document.getElementById('parcelas').value) || 1,
        dataCriacao: new Date(dataFoco.getFullYear(), dataFoco.getMonth(), 1).toISOString().substring(0, 7)
    };

    if (dados.tipo === 'parcelado') {
        const vParc = dados.valor / dados.parcelas;
        for(let i = 0; i < dados.parcelas; i++) {
            const d = new Date(dataFoco.getFullYear(), dataFoco.getMonth() + i, 1);
            transacoes.push({
                ...dados,
                id: Date.now() + i,
                valor: vParc,
                descricao: `${dados.desc} (${i+1}/${dados.parcelas})`,
                dataMes: d.toISOString().substring(0, 7),
                tipo: 'parcela'
            });
        }
    } else {
        // Unico ou Recorrente
        transacoes.push({
            ...dados,
            dataMes: dados.dataCriacao, // Recorrente usa isso como data de início
        });
    }

    localStorage.setItem('db_finance_poc', JSON.stringify(transacoes));
    form.reset();
    toggleCampos('unico');
    render();
});

function render() {
    const mesAlvo = dataFoco.toISOString().substring(0, 7);
    mesDisplay.innerText = dataFoco.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    // Filtrar o que aparece neste mês
    const visiveis = transacoes.filter(t => {
        if (t.tipo === 'recorrente') return mesAlvo >= t.dataMes;
        if (t.tipo === 'unico' || t.tipo === 'parcela') return t.dataMes === mesAlvo;
        return false;
    });

    // 1. Dashboard
    dashDoc.innerHTML = '';
    const gastosCat = visiveis.reduce((acc, t) => {
        acc[t.cat] = (acc[t.cat] || 0) + t.valor;
        return acc;
    }, {});

    Object.keys(REGRAS).forEach(c => {
        const teto = SALARIO * REGRAS[c];
        const gasto = gastosCat[c] || 0;
        const saldo = teto - gasto;
        const perc = Math.min((gasto/teto)*100, 100);

        dashDoc.innerHTML += `
            <div class="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div class="flex justify-between items-start mb-2">
                    <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest">${c}</p>
                    <span class="text-[10px] font-bold ${saldo < 0 ? 'text-red-500' : 'text-green-500'} bg-gray-50 px-2 py-1 rounded-lg">
                        ${saldo < 0 ? 'ESTOURADO' : 'OK'}
                    </span>
                </div>
                <p class="text-2xl font-black ${saldo < 0 ? 'text-red-600' : 'text-gray-800'}">R$ ${saldo.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</p>
                <div class="w-full bg-gray-100 h-2 rounded-full mt-4 overflow-hidden">
                    <div class="h-full ${saldo < 0 ? 'bg-red-500' : 'bg-blue-500'} transition-all duration-500" style="width: ${perc}%"></div>
                </div>
                <div class="flex justify-between mt-2 text-[9px] font-bold text-gray-400 uppercase">
                    <span>Gasto: R$ ${gasto.toLocaleString('pt-BR')}</span>
                    <span>Teto: R$ ${teto.toLocaleString('pt-BR')}</span>
                </div>
            </div>
        `;
    });

    // 2. Lista
    listaDoc.innerHTML = '';
    if (visiveis.length === 0) {
        listaDoc.innerHTML = '<div class="text-center py-20 text-gray-300 font-bold italic text-sm">Nada planejado para este mês.</div>';
    }

    visiveis.sort((a,b) => b.id - a.id).forEach(t => {
        listaDoc.innerHTML += `
            <div class="flex justify-between items-center p-4 bg-gray-50 rounded-xl border border-gray-100 hover:border-blue-200 transition-all group">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-white border flex items-center justify-center text-lg shadow-sm">
                        ${t.tipo === 'recorrente' ? '🔄' : t.cartao ? '💳' : '💰'}
                    </div>
                    <div>
                        <p class="text-sm font-black text-gray-700">${t.desc.toUpperCase()}</p>
                        <div class="flex gap-2 items-center">
                            <span class="text-[9px] font-bold text-gray-400 uppercase">${t.cat}</span>
                            ${t.cartao ? `<span class="text-[9px] font-black text-orange-400 bg-orange-50 px-1.5 rounded uppercase border border-orange-100">${t.cartao}</span>` : ''}
                        </div>
                    </div>
                </div>
                <div class="text-right">
                    <p class="text-sm font-black text-gray-800">R$ ${t.valor.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</p>
                    <p class="text-[9px] font-bold text-gray-400 uppercase">${t.tipo}</p>
                </div>
            </div>
        `;
    });
}

render();
