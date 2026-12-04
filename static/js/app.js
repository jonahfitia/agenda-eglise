const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

const api = async(method, url, body) => {
    const r = await fetch(url, {
        method,
        headers: {
            'Content-type': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Une erreur est survenue.');
    }
    return r.status === 204 ? null : r.json();
};

let store = [];
let departements = [];
const activeDeps = new Set();
let selectedDeps = new Set();
let editingEventId = null;
let infoEvent = null;
let listeSelected = new Set();
let bulkEditQueue = [];
let listeVisibleIds = new Set();
let listePage = 1;
let listePageSize = 10;
let editingDepId = null;
let cal = null;

const CATEGORY_LABEL = {
    eglise_locale: 'Église locale',
    district: 'District',
    region: 'Région',
    federation: 'Fédération',
    union: 'Union',
    division: 'Division',
    mondiale: 'Mondiale'
};
const CATEGORY_COLOR = {
    eglise_locale: '#0d018b',
    district: '#2563eb',
    region: '#7c3aed',
    federation: '#d97706',
    union: '#059669',
    division: '#be185d',
    mondiale: '#92400e'
};
const type_programme_LABEL = {
    formation: 'Formation',
    reunion: 'Réunion',
    'fiaraha-mivavaka': 'Fiaraha-mivavaka',
    lasy: 'Lasy',
    concert: 'Concert',
    autres: 'Autres'
};

function toast(msg, isError = false) {
    const t = $('toast');
    t.textContent = msg;
    t.className = 'show' + (isError ? ' error' : '');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('show', 'error'), 3500);
}

/* ---------- Chargement ---------- */
async function loadDepartements() {
    try {
        departements = await api('GET', '/api/departements');
        renderDeptList();
        renderDeptChips();
        renderDeptSelector();
        $('status').textContent = `Connecté (${departements.length} départements)`;
        initListeFilters();
    } catch (e) {
        $('status').textContent = 'Erreur départements : ' + e.message;
        toast('Erreur chargement départements', true);
    }
}

async function loadEvents() {
    try {
        store = await api('GET', '/api/events');
        cal.refetchEvents();
        renderDeptChips();
        renderListe();
        toast(`${store.length} événement(s) chargé(s)`);
    } catch (e) {
        $('status').textContent = 'Erreur événements : ' + e.message;
        toast('Erreur chargement événements', true);
    }
}

/* ---------- Liste : filtres ---------- */

function initListeFilters() {
    const selType = $('filtre-type');
    const selCat = $('filtre-categorie');
    const selDep = $('filtre-departement');

    Object.entries(type_programme_LABEL).forEach(([v, l]) => {
        selType.add(new Option(l, v));
    });
    Object.entries(CATEGORY_LABEL).forEach(([v, l]) => {
        selCat.add(new Option(l, v));
    });
    departements.forEach(d => {
        selDep.add(new Option(d.nom, d.id));
    });

    const onChange = () => { listePage = 1; renderListe(); };
    $('filtre-date').addEventListener('input', onChange);
    selType.addEventListener('change', onChange);
    selCat.addEventListener('change', onChange);
    selDep.addEventListener('change', onChange);
    $('filtre-reset').onclick = () => {
        listePage = 1;
        $('filtre-date').value = '';
        selType.value = '';
        selCat.value = '';
        selDep.value = '';
        renderListe();
    };
}

function updateBulkBar() {
    const bar = $('liste-bulk');
    const count = $('bulk-count');
    if (listeSelected.size > 0) {
        bar.classList.remove('hidden');
        count.textContent = `${listeSelected.size} sélectionné(s)`;
    } else {
        bar.classList.add('hidden');
    }
}

function renderListe() {
    const dateV = $('filtre-date').value;
    const typeV = $('filtre-type').value;
    const catV = $('filtre-categorie').value;
    const depV = $('filtre-departement').value;

    const filtered = store.filter(e => {
        if (dateV && e.date !== dateV) return false;
        if (typeV && e.type_programme !== typeV) return false;
        if (catV && e.category !== catV) return false;
        if (depV && !(e.departement_ids || []).includes(depV)) return false;
        return true;
    });

    const total = filtered.length;
    $('liste-count').textContent = total === 0
        ? 'Aucun événement trouvé'
        : `${total} événement${total > 1 ? 's' : ''} trouvé${total > 1 ? 's' : ''}`;

    const totalPages = Math.ceil(total / listePageSize) || 1;
    if (listePage < 1) listePage = 1;
    if (listePage > totalPages) listePage = totalPages;

    const start = (listePage - 1) * listePageSize;
    const pageItems = filtered.slice(start, start + listePageSize);

    listeVisibleIds = new Set(pageItems.map(e => e.id));

    const body = $('liste-body');
    const empty = $('liste-empty');
    const pagination = $('liste-pagination');
    if (!total) {
        body.innerHTML = '';
        empty.classList.remove('hidden');
        pagination.classList.add('hidden');
        $('liste-checkall').checked = false;
        updateBulkBar();
        updatePaginationUI(totalPages);
        return;
    }
    empty.classList.add('hidden');
    pagination.classList.remove('hidden');

    body.innerHTML = pageItems.map(e => {
        const catLabel = CATEGORY_LABEL[e.category] || e.category || '—';
        const typeLabel = type_programme_LABEL[e.type_programme] || e.type_programme || '—';
        const deps = (e.departements || []).map(d => d.nom).join(', ') || '—';
        const checked = listeSelected.has(e.id) ? 'checked' : '';
        return `
        <tr class="${listeSelected.has(e.id) ? 'selected' : ''}">
            <td class="liste-th-check"><input type="checkbox" class="liste-row-check" data-id="${esc(e.id)}" ${checked} /></td>
            <td>${frDateShort(e.date)}</td>
            <td>${esc(e.titre)}</td>
            <td>${esc(deps)}</td>
            <td><span class="badge badge-cat">${esc(catLabel)}</span></td>
            <td><span class="badge badge-type">${esc(typeLabel)}</span></td>
            <td class="liste-th-act">
                <div class="liste-act">
                    <button type="button" class="icon-btn edit" data-act="edit" data-id="${esc(e.id)}" title="Modifier">✏️</button>
                </div>
            </td>
        </tr>`;
    }).join('');

    const allVisibleSelected = listeVisibleIds.size > 0 && [...listeVisibleIds].every(id => listeSelected.has(id));
    $('liste-checkall').checked = allVisibleSelected;
    updateBulkBar();
    updatePaginationUI(totalPages);
}

function updatePaginationUI(totalPages) {
    $('liste-page-num').textContent = listePage;
    $('liste-page-total').textContent = totalPages;
    $('liste-prev').disabled = listePage <= 1;
    $('liste-next').disabled = listePage >= totalPages;
}

/* ---------- Liste : sélection ---------- */

$('liste-checkall').onclick = () => {
    const check = $('liste-checkall').checked;
    if (check) {
        listeVisibleIds.forEach(id => listeSelected.add(id));
    } else {
        listeVisibleIds.forEach(id => listeSelected.delete(id));
    }
    renderListe();
};

$('liste-body').addEventListener('change', (e) => {
    const cb = e.target.closest('.liste-row-check');
    if (!cb) return;
    const id = cb.dataset.id;
    if (cb.checked) listeSelected.add(id);
    else listeSelected.delete(id);
    renderListe();
});

$('liste-body').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'edit') {
        const ev = store.find(x => x.id === btn.dataset.id);
        if (ev) openDlg(ev);
    }
});

$('liste-prev').onclick = () => { listePage--; renderListe(); };
$('liste-next').onclick = () => { listePage++; renderListe(); };

/* ---------- Liste : actions groupées ---------- */

$('bulk-del').onclick = async() => {
    const ids = [...listeSelected];
    if (!ids.length) return;
    if (!confirm(`Supprimer ${ids.length} événement(s) ?`)) return;
    try {
        for (const id of ids) await api('DELETE', `/api/events/${id}`);
        store = store.filter(x => !listeSelected.has(x.id));
        listeSelected.clear();
        $('liste-checkall').checked = false;
        renderListe();
        cal.refetchEvents();
        renderDeptChips();
        toast(`${ids.length} événement(s) supprimé(s)`);
    } catch (x) {
        toast(x.message, true);
    }
};

$('bulk-edit').onclick = () => {
    const ids = [...listeSelected].filter(id => store.find(x => x.id === id));
    if (!ids.length) return;
    bulkEditQueue = ids;
    const first = store.find(x => x.id === bulkEditQueue[0]);
    if (first) openDlg(first);
};

/* ---------- Départements : rendu ---------- */
function renderDeptList() {
    const c = $('dep-list');
    if (!departements.length) {
        c.innerHTML = '<div class="empty"><p>Aucun département pour le moment.</p></div>';
        return;
    }
    c.innerHTML = departements.map(d => {
        const logo = d.logo ?
            `<img class="dep-logo" src="/static/logo/${esc(d.logo)}" alt="logo">` :
            `<div class="dep-logo">${esc((d.nom || '?')[0])}</div>`;
        return `
      <div class="dep-item">
        ${logo}
        <div class="dep-info"><strong>${esc(d.nom)}</strong><small>${esc(d.id)}</small></div>
        <div class="dep-actions">
          <button type="button" class="icon-btn edit" data-act="edit" data-id="${esc(d.id)}" title="Modifier">✏️</button>
          <button type="button" class="icon-btn del" data-act="del" data-id="${esc(d.id)}" title="Supprimer">🗑️</button>
        </div>
      </div>`;
    }).join('');
    c.querySelectorAll('img.dep-logo').forEach(img => {
        img.onerror = () => {
            img.replaceWith(Object.assign(document.createElement('div'), {
                className: 'dep-logo',
                textContent: '?'
            }));
        };
    });
}

function renderDeptChips() {
    // Compter le nombre de jours (événements) liés à chaque département
    const counts = {};
    departements.forEach(d => counts[d.id] = 0);
    store.forEach(e => {
        (e.departements || []).forEach(d => {
            if (counts[d.id] !== undefined) counts[d.id]++;
        });
    });
    $('dep-chips').innerHTML = departements.map(d => `
    <label class="chip ${activeDeps.has(d.id) ? 'selected' : ''}">
      <input type="checkbox" data-d="${esc(d.id)}" ${activeDeps.has(d.id) ? 'checked' : ''}>
      ${esc(d.nom)} (${counts[d.id] || 0})
    </label>`).join('');
}

function syncChipInputs() {
    document.querySelectorAll('#dep-chips input').forEach(i => {
        i.checked = activeDeps.has(i.dataset.d);
        i.parentElement.classList.toggle('selected', i.checked);
    });
}

function renderDeptSelector() {
    $('dep-selector').innerHTML = departements.map(d =>
        `<span class="dep-chip ${selectedDeps.has(d.id) ? 'selected' : ''}" data-id="${esc(d.id)}">${esc(d.nom)}</span>`
    ).join('');
}

/* ---------- Départements : événements (délégation, attachés une seule fois) ---------- */
$('dep-chips').addEventListener('change', (e) => {
    const id = e.target.dataset.d;
    if (!id) return;
    e.target.checked ? activeDeps.add(id) : activeDeps.delete(id);
    syncChipInputs();
    cal.refetchEvents();
});
$('dep-all').onclick = () => {
    departements.forEach(d => activeDeps.add(d.id));
    syncChipInputs();
    cal.refetchEvents();
};
$('dep-none').onclick = () => {
    activeDeps.clear();
    syncChipInputs();
    cal.refetchEvents();
};

$('dep-selector').addEventListener('click', (e) => {
    const el = e.target.closest('.dep-chip');
    if (!el) return;
    const id = el.dataset.id;
    selectedDeps.has(id) ? selectedDeps.delete(id) : selectedDeps.add(id);
    el.classList.toggle('selected', selectedDeps.has(id));
});

$('dep-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'edit') openDepDialog(btn.dataset.id);
    else deleteDep(btn.dataset.id);
});

function openDepDialog(id) {
    const d = departements.find(x => x.id === id);
    if (!d) return;
    editingDepId = id;
    $('dep-dt').textContent = 'Modifier le département';
    $('dep-dt-sub').textContent = 'Modifiez les informations du département.';
    $('dep-nom').value = d.nom;
    $('dep-logo').value = d.logo || '';
    $('dep-del').hidden = false;
    $('dep-err').textContent = '';
    $('dep-dlg').showModal();
}

async function deleteDep(id) {
    if (!confirm('Supprimer ce département ?')) return;
    try {
        await api('DELETE', `/api/departements/${id}`);
        activeDeps.delete(id);
        await loadDepartements();
        loadEvents();
        toast('Département supprimé');
    } catch (e) {
        toast(e.message, true);
    }
}

$('new-dep').onclick = () => {
    editingDepId = null;
    $('dep-dt').textContent = 'Nouveau département';
    $('dep-dt-sub').textContent = 'Créez un nouveau département.';
    $('dep-nom').value = '';
    $('dep-logo').value = '';
    $('dep-del').hidden = true;
    $('dep-err').textContent = '';
    $('dep-dlg').showModal();
};
$('dep-cancel').onclick = () => {
    editingDepId = null;
    $('dep-dlg').close();
};

$('dep-form').addEventListener('submit', async(e) => {
    e.preventDefault();
    const nom = $('dep-nom').value.trim();
    const logo = $('dep-logo').value.trim() || null;
    if (!nom) {
        $('dep-err').textContent = 'Le nom est obligatoire.';
        return;
    }
    try {
        if (editingDepId) await api('PUT', `/api/departements/${editingDepId}`, {
            nom,
            logo
        });
        else await api('POST', '/api/departements', {
            nom,
            logo
        });
        $('dep-dlg').close();
        editingDepId = null;
        await loadDepartements();
        loadEvents();
        toast('Département enregistré');
    } catch (x) {
        $('dep-err').textContent = x.message;
    }
});

$('dep-del').onclick = async() => {
    if (!confirm('Supprimer ce département ?')) return;
    try {
        await api('DELETE', `/api/departements/${editingDepId}`);
        activeDeps.delete(editingDepId);
        $('dep-dlg').close();
        editingDepId = null;
        await loadDepartements();
        loadEvents();
        toast('Département supprimé');
    } catch (x) {
        $('dep-err').textContent = x.message;
    }
};

/* ---------- Événements : dialogue ---------- */
function openDlg(ev) {
    editingEventId = ev.id || null;
    $('err').textContent = '';
    $('dt').textContent = editingEventId ? "Modifier l'événement" : 'Nouvel événement';
    $('dt-sub').textContent = editingEventId ? 'Modifiez les détails ci-dessous.' : 'Créez un nouvel événement.';
    $('title').value = ev.titre || '';
    $('contenu').value = ev.contenu || '';
    $('date').value = ev.date || '';
    $('jourferie').checked = !!ev.jourferie;
    $('lieu').value = ev.lieu || '';
    $('heuredebut').value = ev.heuredebut ? ev.heuredebut.slice(0, 5) : '';
    $('heurefin').value = ev.heurefin ? ev.heurefin.slice(0, 5) : '';
    $('category').value = ev.category || '';
    $('type_programme').value = ev.type_programme || '';
    selectedDeps = new Set((ev.departements || []).map(d => d.id));
    renderDeptSelector();
    $('rec-box').classList.toggle('hidden', !!editingEventId); // pas de répétition en modification
    resetRecurrence($('date').value);
    $('del').hidden = !editingEventId || bulkEditQueue.length > 0;
    $('dlg').showModal();
}

function openInfoDlg(ev) {
    infoEvent = { id: ev.id, ...ev.extendedProps };
    const p = ev.extendedProps;
    $('info-titre').textContent = p.titre || '—';
    $('info-date').textContent = frDateShort(p.date) || p.date || '—';
    $('info-lieu').textContent = p.lieu || '—';
    $('info-hdebut').textContent = p.heuredebut ? p.heuredebut.slice(0, 5) : '—';
    $('info-hfin').textContent = p.heurefin ? p.heurefin.slice(0, 5) : '—';
    $('info-cat').textContent = p.categoryLabel || p.category || '—';
    $('info-type').textContent = p.type_programmeLabel || p.type_programme || '—';
    $('info-dep').textContent = (p.departements || []).map(d => d.nom).join(', ') || '—';
    $('info-jourferie').textContent = p.jourferie ? 'Oui' : 'Non';
    $('info-contenu').textContent = p.contenu || '—';
    $('info-del').hidden = !infoEvent.id;
    $('info-dlg').showModal();
}

$('new').onclick = () => openDlg({
    id: null,
    titre: '',
    contenu: '',
    date: new Date().toISOString().slice(0, 10),
    lieu: '',
    category: '',
    type_programme: '',
    departements: [],
});

$('new-liste').onclick = $('new').onclick;

$('cancel').onclick = () => {
    editingEventId = null;
    selectedDeps.clear();
    $('dlg').close();
};

$('info-close').onclick = () => $('info-dlg').close();
$('info-cancel').onclick = () => $('info-dlg').close();
$('info-edit').onclick = () => {
    $('info-dlg').close();
    openDlg(infoEvent);
};

$('info-del').onclick = async() => {
    if (!confirm('Supprimer cet événement ?')) return;
    try {
        await api('DELETE', `/api/events/${infoEvent.id}`);
        store = store.filter(x => x.id !== infoEvent.id);
        infoEvent = null;
        $('info-dlg').close();
        cal.refetchEvents();
        renderDeptChips();
        toast('Événement supprimé');
    } catch (x) {
        $('info-err').textContent = x.message;
    }
};

$('form').addEventListener('submit', async(e) => {
    e.preventDefault();
    const dateVal = $('date').value;
    if (!dateVal) {
        $('err').textContent = 'Choisissez une date.';
        return;
    }
    const ev = {
        titre: $('title').value.trim(),
        contenu: $('contenu').value.trim(),
        date: dateVal,
        jourferie: $('jourferie').checked,
        lieu: $('lieu').value.trim(),
        heuredebut: $('heuredebut').value || null,
        heurefin: $('heurefin').value || null,
        category: $('category').value || null,
        type_programme: $('type_programme').value || null,
        departements: Array.from(selectedDeps),
        recurrence: editingEventId ? null : readRecurrence(),
    };
    console.log(ev);
    console.log(!ev.titre);
    if (!ev.titre) {
        $('err').textContent = 'Titre obligatoire.';
        return;
    }
    if (ev.recurrence) {
        if (ev.recurrence.freq === 'weekly' && !ev.recurrence.byweekday.length) {
            $('err').textContent = 'Choisissez au moins un jour de la semaine.';
            return;
        }
        if (ev.recurrence.end.type_programme === 'until' &&
            (!ev.recurrence.end.until || ev.recurrence.end.until < dateVal)) {
            $('err').textContent = 'La date de fin doit être après la date de début.';
            return;
        }
    }
    try {
        const isCreation = !editingEventId;
        const created = isCreation ?
            await api('POST', '/api/events', ev) :
            await api('PUT', `/api/events/${editingEventId}`, ev);
        (Array.isArray(created) ? created : [created]).forEach(item => {
            const i = store.findIndex(x => x.id === item.id);
            if (i >= 0) store[i] = item;
            else store.push(item);
        });
        const n = Array.isArray(created) ? created.length : 1;

        if (bulkEditQueue.length && bulkEditQueue[0] === editingEventId) {
            bulkEditQueue.shift();
        }

        if (bulkEditQueue.length > 0) {
            const next = store.find(x => x.id === bulkEditQueue[0]);
            if (next) openDlg(next);
            else {
                bulkEditQueue = [];
                editingEventId = null;
                selectedDeps.clear();
                $('dlg').close();
            }
        } else {
            editingEventId = null;
            selectedDeps.clear();
            $('dlg').close();
        }

        cal.refetchEvents();
        renderDeptChips();
        renderListe();

        if (!bulkEditQueue.length) {
            toast(n > 1 ? `${n} événements créés` : 'Événement enregistré');
            if (isCreation && Array.isArray(created) && created.length > 0) {
                const dates = created.map(item => frDateShort(item.date)).filter(Boolean);
                const sticker = $('confirm-sticker');
                sticker.innerHTML = `<strong>Enregistrement réussi — ${n} événement(s) :</strong><br>${dates.join(', ')}`;
                sticker.classList.add('show');
                setTimeout(() => sticker.classList.remove('show'), 5000);
            }
        }
    } catch (x) {
        $('err').textContent = x.message;
    }
});

$('del').onclick = async() => {
    if (!confirm('Supprimer cet événement ?')) return;
    try {
        await api('DELETE', `/api/events/${editingEventId}`);
        store = store.filter(x => x.id !== editingEventId);
        editingEventId = null;
        selectedDeps.clear();
        $('dlg').close();
        cal.refetchEvents();
        renderDeptChips();
        toast('Événement supprimé');
    } catch (x) {
        $('err').textContent = x.message;
    }
};

/* ---------- Répétition dynamique ---------- */
const WD = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']; // 0 = lundi
const UNIT = {
    daily: 'jour(s)',
    weekly: 'semaine(s)',
    monthly: 'mois',
    yearly: 'an(s)'
};
const EVERY = {
    daily: 'Tous les jours',
    weekly: 'Toutes les semaines',
    monthly: 'Tous les mois',
    yearly: 'Tous les ans'
};
const NTH = {
    '1': 'premier',
    '2': 'deuxième',
    '3': 'troisième',
    '4': 'quatrième',
    '-1': 'dernier'
};
const wdOf = (iso) => (new Date(iso + 'T00:00:00').getDay() + 6) % 7;
const frDate = (iso) => iso ? iso.split('-').reverse().join('/') : '';
const frDateShort = (iso) => {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    const wd = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][d.getDay()];
    const mo = ['jan', 'fév', 'mar', 'avr', 'mai', 'jun', 'jui', 'aoû', 'sep', 'oct', 'nov', 'déc'][d.getMonth()];
    return `${wd}. ${d.getDate()} ${mo} ${d.getFullYear()}`;
};

$('rec-week').innerHTML = WD.map((n, i) =>
    `<label><input type="checkbox" value="${i}">${n.slice(0, 3)}.</label>`).join('');
$('rec-wd').innerHTML = WD.map((n, i) => `<option value="${i}">${n}</option>`).join('');

function readRecurrence() {
    const freq = $('rec-freq').value;
    if (freq === 'none') return null;
    const r = {
        freq,
        interval: Math.max(1, parseInt($('rec-interval').value, 10) || 1)
    };
    if (freq === 'weekly') r.byweekday = [...document.querySelectorAll('#rec-week input:checked')].map(i => +i.value);
    if (freq === 'monthly') {
        r.monthly_mode = document.querySelector('input[name=rec-mm]:checked').value;
        r.nth = +$('rec-nth').value;
        r.weekday = +$('rec-wd').value;
    }
    r.end = {
        type_programme: document.querySelector('input[name=rec-end]:checked').value,
        count: parseInt($('rec-count').value, 10) || 10,
        until: $('rec-until').value || null,
    };
    return r;
}

function recSummary() {
    const r = readRecurrence();
    if (!r) return '';
    let s = r.interval === 1 ? EVERY[r.freq] : `Tous les ${r.interval} ${UNIT[r.freq].replace('(s)', 's')}`;
    if (r.freq === 'weekly' && r.byweekday.length) s += ' le ' + r.byweekday.map(i => WD[i]).join(', ');
    if (r.freq === 'monthly') {
        s += r.monthly_mode === 'nth' ?
            ` le ${NTH[r.nth]} ${WD[r.weekday]}` :
            ` le ${parseInt(($('date').value || '').slice(8), 10) || ''} du mois`;
    }
    if (r.end.type_programme === 'count') s += `, ${r.end.count} fois`;
    else if (r.end.type_programme === 'until' && r.end.until) s += `, jusqu'au ${frDate(r.end.until)}`;
    else s += ' (2 ans maximum)';
    return s;
}

function refreshRec() {
    const f = $('rec-freq').value;
    $('rec-opts').classList.toggle('hidden', f === 'none');
    $('rec-week').classList.toggle('hidden', f !== 'weekly');
    $('rec-month').classList.toggle('hidden', f !== 'monthly');
    $('rec-unit').textContent = UNIT[f] || '';
    const day = parseInt(($('date').value || '').slice(8), 10);
    $('rec-mm-day').textContent = `Le ${day || '…'} de chaque mois`;
    $('rec-sum').textContent = recSummary();
}

function resetRecurrence(iso) {
    $('rec-freq').value = 'none';
    $('rec-interval').value = 1;
    $('rec-count').value = 10;
    $('rec-until').value = '';
    document.querySelector('input[name=rec-end][value=never]').checked = true;
    document.querySelector('input[name=rec-mm][value=day]').checked = true;
    document.querySelectorAll('#rec-week input').forEach(i => i.checked = false);
    prefillRecFromDate(iso);
    refreshRec();
}

// Pré-sélectionne le jour de la semaine / le rang (ex. 1er samedi) de la date choisie
function prefillRecFromDate(iso) {
    if (!iso) return;
    const wd = wdOf(iso);
    $('rec-wd').value = wd;
    const day = parseInt(iso.slice(8), 10);
    $('rec-nth').value = String(Math.min(4, Math.ceil(day / 7)));
    if (!document.querySelector('#rec-week input:checked')) {
        const box = document.querySelector(`#rec-week input[value="${wd}"]`);
        if (box) box.checked = true;
    }
}

$('rec-box').addEventListener('input', refreshRec);
$('rec-box').addEventListener('change', refreshRec);
$('date').addEventListener('change', () => {
    document.querySelectorAll('#rec-week input').forEach(i => i.checked = false);
    prefillRecFromDate($('date').value);
    refreshRec();
});

/* ---------- Calendrier ---------- */
cal = new FullCalendar.Calendar($('cal'), {
    locale: 'fr',
    firstDay: 0,
    height: 'auto',
    initialView: 'dayGridMonth',
    headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: 'dayGridMonth,timeGridWeek,timeGridDay,listMonth',
    },
    buttonText: {
        listMonth: 'Liste',
        today: "Aujourd'hui"
    },
    dayCellDidMount(info) {
        if (info.date.getDay() === 6) { // samedi (dimanche=0)
            info.el.style.backgroundColor = 'var(--sabbath)';
        }
    },
    dayMaxEvents: true,
    nowIndicator: true,
    eventSources: [{
        events(info, ok) {
            const filtered = store.filter(e => {
                if (activeDeps.size === 0) return true;
                return (e.departements || []).some(d => activeDeps.has(d.id));
            });
            ok(filtered.map(e => {
                const color = CATEGORY_COLOR[e.category] || CATEGORY_COLOR.eglise_locale;
                const start = e.heuredebut ? `${e.date}T${e.heuredebut}` : e.date;
                const end = e.heurefin ? `${e.date}T${e.heurefin}` : null;
                return {
                    id: e.id,
                    title: e.titre,
                    start: start,
                    end: end,
                    allDay: !e.heuredebut,
                    backgroundColor: color,
                    borderColor: color,
                    className: e.jourferie ? ['fc-event-ferie'] : [],
                    extendedProps: {
                        titre: e.titre,
                        contenu: e.contenu,
                        date: e.date,
                        jourferie: e.jourferie,
                        heuredebut: e.heuredebut,
                        heurefin: e.heurefin,
                        lieu: e.lieu,
                        category: e.category,
                        type_programme: e.type_programme,
                        categoryLabel: CATEGORY_LABEL[e.category] || e.category,
                        type_programmeLabel: type_programme_LABEL[e.type_programme] || e.type_programme,
                        departements: e.departements || [],
                    },
                };
            }));
        }
    }],
    dateClick(i) {
        openDlg({
            id: null,
            titre: '',
            contenu: '',
            date: i.dateStr.slice(0, 10),
            lieu: '',
            category: '',
            type_programme: '',
            departements: [],
        });
    },
    eventClick(i) {
        openInfoDlg(i.event);
    },
});
cal.render();

/* ---------- Onglets ---------- */
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        $('section-calendrier').classList.toggle('hidden', tab.dataset.tab !== 'calendrier');
        $('section-departements').classList.toggle('hidden', tab.dataset.tab !== 'departements');
        $('section-liste').classList.toggle('hidden', tab.dataset.tab !== 'liste');
        if (tab.dataset.tab === 'calendrier') cal.updateSize();
        if (tab.dataset.tab === 'liste') renderListe();
    });
});

/* ---------- Thème ---------- */
(() => {
    const root = document.documentElement;
    try {
        const saved = localStorage.getItem('theme');
        if (saved) root.setAttribute('data-theme', saved);
    } catch (_) {}
    $('theme').onclick = () => {
        const cur = root.getAttribute('data-theme');
        const dark = cur === 'dark' || (!cur && matchMedia('(prefers-color-scheme: dark)').matches);
        const next = dark ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try {
            localStorage.setItem('theme', next);
        } catch (_) {}
    };
})();

/* ---------- Démarrage ---------- */
loadDepartements().then(loadEvents).catch(e => {
    $('status').textContent = 'Erreur : ' + e.message;
});