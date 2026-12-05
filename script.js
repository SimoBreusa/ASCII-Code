const $ = id => document.getElementById(id);
const defaults = { mode: 'ascii', caseSensitive: false, letters: true, numbers: true, spaces: false, special: false };
const keys = ['caseSensitive', 'letters', 'numbers', 'spaces', 'special'];

// Memorizzazione locale delle preferenze (non del testo inserito)
function leggi(chiave) {
    try { return localStorage.getItem(chiave); } catch { return null; }
}
function salva(chiave, valore) {
    try { localStorage.setItem(chiave, valore); } catch { /* Storage non disponibile */ }
}
function impostazioni() {
    const config = { mode: document.querySelector('input[name="mode"]:checked').value };
    for (const key of keys) config[key] = $(key).checked;
    return config;
}
function applica(config) {
    document.querySelector(`input[name="mode"][value="${config.mode === 'unicode' ? 'unicode' : 'ascii'}"]`).checked = true;
    for (const key of keys) $(key).checked = typeof config[key] === 'boolean' ? config[key] : defaults[key];
}

// Filtraggio e somma dei codici numerici dei caratteri
function elabora(testo, config) {
    let somma = 0;
    let ignorati = 0;
    const caratteri = [];
    // Conversione in minuscolo prima del filtraggio, come nell'algoritmo originale
    const pulito = config.caseSensitive ? testo : testo.toLowerCase();
    for (const carattere of pulito) {
        const valore = carattere.codePointAt(0);
        let considera = false;
        if (config.mode === 'ascii') {
            if (/[a-zA-Z]/.test(carattere)) considera = config.letters;
            else if (/[0-9]/.test(carattere)) considera = config.numbers;
            else if (carattere === ' ') considera = config.spaces;
            else if (valore >= 33 && valore <= 126) considera = config.special;
        } else {
            if (/\p{L}/u.test(carattere)) considera = config.letters;
            else if (/\p{N}/u.test(carattere)) considera = config.numbers;
            else if (/\p{Zs}/u.test(carattere)) considera = config.spaces;
            else if (/[\p{P}\p{S}\p{M}]/u.test(carattere)) considera = config.special;
        }
        if (considera) {
            caratteri.push({ carattere, valore });
            somma += valore;
        } else ignorati++;
    }
    return { somma, caratteri, ignorati, inseriti: [...pulito].length };
}

// Aggiornamento dell'interfaccia in tempo reale
function aggiorna() {
    const config = impostazioni();
    const risultato = elabora($('testo').value, config);
    const mode = config.mode === 'ascii' ? 'ASCII' : 'Unicode';
    $('risultato').textContent = risultato.somma;
    $('total').textContent = risultato.somma;
    $('inserted').textContent = risultato.inseriti;
    $('included').textContent = risultato.caratteri.length;
    $('ignored').textContent = risultato.ignorati;
    $('processed').textContent = risultato.caratteri.map(c => c.carattere).join('') || '—';
    $('result-label').textContent = `CODICE GENERATO · ${mode.toUpperCase()}`;
    $('value-label').textContent = `Valore ${mode}`;
    $('mode-info').textContent = config.mode === 'ascii' ? 'Caratteri ASCII standard (0–127).' : 'Code point Unicode, comprese lettere accentate ed emoji.';
    $('copy-status').textContent = '';
    const righe = document.createDocumentFragment();
    for (const { carattere, valore } of risultato.caratteri) {
        const riga = document.createElement('tr');
        riga.insertCell().textContent = /\p{Zs}/u.test(carattere) ? 'Spazio' : carattere;
        riga.insertCell().textContent = valore;
        righe.append(riga);
    }
    $('values').replaceChildren(righe);
    salva('ascii-code-settings', JSON.stringify(config));
}

// Gestione della modalità chiara e scura
function tema(valore) {
    document.documentElement.dataset.theme = valore;
    $('light').setAttribute('aria-pressed', String(valore === 'light'));
    $('dark').setAttribute('aria-pressed', String(valore === 'dark'));
    salva('ascii-code-theme', valore);
}
$('light').addEventListener('click', () => tema('light'));
$('dark').addEventListener('click', () => tema('dark'));
$('testo').addEventListener('input', aggiorna);
document.querySelectorAll('input').forEach(input => input.addEventListener('change', aggiorna));
$('reset').addEventListener('click', () => { applica(defaults); aggiorna(); });
$('copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText($('risultato').textContent);
        $('copy-status').textContent = 'Codice copiato!';
    } catch {
        $('copy-status').textContent = 'Copia non disponibile: seleziona il risultato manualmente.';
    }
});

// Caricamento delle preferenze all'avvio
let config = defaults;
try { config = { ...defaults, ...JSON.parse(leggi('ascii-code-settings') || '{}') }; } catch { /* Preferenze non valide */ }
applica(config);
const temaSalvato = leggi('ascii-code-theme');
tema(['light', 'dark'].includes(temaSalvato) ? temaSalvato : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
aggiorna();
