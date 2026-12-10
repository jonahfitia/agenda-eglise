const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));

const api = async (method, path, body) => {
    const url = `${SUPABASE_URL}/rest/v1/${path}`;
    const r = await fetch(url, {
        method,
        headers: {
            'apikey': SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation',
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || d.message || 'Une erreur est survenue.');
    }
    if (r.status === 204) return null;
    const text = await r.text();
    if (!text) return null;
    return JSON.parse(text);
};

let store = [];
let ferieDates = new Set();
let departements = [];
let typesProgramme = [];
let depById = new Map();
let activeDeps = new Set();
let activeTypes = new Set();
let showFerie = true;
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

/* ---------- Récurrence (JS, remplace dateutil.rrule) ---------- */
const MAX_OCC = 366;
const DEFAULT_SPAN_DAYS = 730;

function pad2(n) { return String(n).padStart(2, '0'); }
function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function isoDate(d) { return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return startOfDay(r); }
function addMonths(d, n) {
    const r = new Date(d.getFullYear(), d.getMonth() + n, d.getDate());
    const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
    if (r.getDate() > last) r.setDate(last);
    return startOfDay(r);
}
function addYears(d, n) { return addMonths(d, n * 12); }
function getDayPy(d) { return (d.getDay() + 6) % 7; } // 0 = lundi

function nthWeekdayOfMonth(year, month, wd, nth) {
    const first = new Date(year, month, 1);
    const firstWd = getDayPy(first);
    let day;
    if (nth === -1) {
        const last = new Date(year, month + 1, 0);
        const lastWd = getDayPy(last);
        const off = (wd - lastWd + 7) % 7;
        day = last.getDate() - off;
        if (day < 1) day += 7;
    } else {
        const off = (wd - firstWd + 7) % 7;
        day = 1 + off + (nth - 1) * 7;
        const lastDay = new Date(year, month + 1, 0).getDate();
        if (day > lastDay) return null;
    }
    return day;
}

function expandDates(start, rec) {
    if (!rec || rec.freq === 'none') return [isoDate(startOfDay(new Date(start)))];
    const freq = rec.freq;
    const interval = Math.max(1, parseInt(rec.interval) || 1);
    const results = [];
    let current = startOfDay(new Date(start));
    const until = rec.end && rec.end.type_programme === 'until' && rec.end.until
        ? startOfDay(new Date(rec.end.until)) : null;
    const countLimit = rec.end && rec.end.type_programme === 'count'
        ? Math.min(Math.max(1, parseInt(rec.end.count) || 1), MAX_OCC) : MAX_OCC;
    const stopLimit = until || addDays(current, DEFAULT_SPAN_DAYS);
    let emitted = 0;
    while (emitted < countLimit && current <= stopLimit) {
        results.push(isoDate(current));
        emitted++;
        let next = null;
        if (freq === 'daily') {
            next = addDays(current, interval);
        } else if (freq === 'weekly') {
            const byweekday = rec.byweekday || [getDayPy(current)];
            let found = null;
            for (let i = 1; i <= interval * 7 + 7; i++) {
                const cand = addDays(current, i);
                if (byweekday.includes(getDayPy(cand))) { found = cand; break; }
            }
            next = found;
        } else if (freq === 'monthly') {
            if (rec.monthly_mode === 'nth') {
                const nth = parseInt(rec.nth) || 1;
                const wd = parseInt(rec.weekday) || getDayPy(current);
                const base = addMonths(current, interval);
                const day = nthWeekdayOfMonth(base.getFullYear(), base.getMonth(), wd, nth);
                next = day !== null ? new Date(base.getFullYear(), base.getMonth(), day) : null;
            } else {
                const day = current.getDate();
                const base = addMonths(current, interval);
                const last = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
                next = new Date(base.getFullYear(), base.getMonth(), Math.min(day, last));
            }
        } else if (freq === 'yearly') {
            next = addYears(current, interval);
        }
        if (!next || next <= current || next > stopLimit) break;
        current = next;
    }
    if (results.length === 0) throw new Error('Cette répétition ne génère aucune date.');
    return results;
}

/* ---------- Chargement ---------- */
async function loadDepartements() {
    try {
        departements = await api('GET', 'departement?order=nom.asc');
        depById = new Map(departements.map(d => [d.id, d]));
        renderDeptList();
        renderDeptSelect();
renderTypeSelect();
        renderDeptSelector();
        $('status').textContent = `Connecté (${departements.length} départements)`;
        initListeFilters();
    } catch (e) {
        $('status').textContent = 'Erreur départements : ' + e.message;
        toast('Erreur chargement départements', true);
    }
}

async function loadTypesProgramme() {
    try {
        typesProgramme = await api('GET', 'type_programme?order=nom.asc');
        console.log(typesProgramme);
        renderTypesList();
        renderTypeSelector();
        initListeFilters();
        toast(`${typesProgramme.length} type(s) de programme chargé(s)`);
    } catch (e) {
        $('status').textContent = 'Erreur types de programme : ' + e.message;
        toast('Erreur chargement types de programme', true);
    }
}

async function loadEvents() {
    try {
        store = await api('GET', 'programme?order=date.asc');
        ferieDates = new Set(store.filter(e => e.jourferie).map(e => e.date));
        cal.refetchEvents();
        cal.render();
        renderDeptSelect();
        renderTypeSelect();
        renderListe();
        renderAnneeSelect();
        toast(`${store.length} événement(s) chargé(s)`);
    } catch (e) {
        $('status').textContent = 'Erreur événements : ' + e.message;
        toast('Erreur chargement événements', true);
    }
}

/* ---------- Liste : filtres ---------- */

const MOIS_LABEL = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

function initListeFilters() {
    const selMois = $('filtre-mois');
    const selAnnee = $('filtre-annee');
    const selType = $('filtre-type');
    const selCat = $('filtre-categorie');
    const selDep = $('filtre-departement');

    for (let m = 1; m <= 12; m++) {
        selMois.add(new Option(MOIS_LABEL[m - 1], String(m).padStart(2, '0')));
    }

    typesProgramme.forEach(t => {
        selType.add(new Option(t.nom, t.id));
    });
    Object.entries(CATEGORY_LABEL).forEach(([v, l]) => {
        selCat.add(new Option(l, v));
    });
    departements.forEach(d => {
        selDep.add(new Option(d.nom, d.id));
    });

    const onChange = () => { listePage = 1; renderListe(); };
    selMois.addEventListener('change', onChange);
    selAnnee.addEventListener('change', onChange);
    selType.addEventListener('change', onChange);
    selCat.addEventListener('change', onChange);
    selDep.addEventListener('change', onChange);
    $('filtre-reset').onclick = () => {
        listePage = 1;
        selMois.value = '';
        selAnnee.value = '';
        selType.value = '';
        selCat.value = '';
        selDep.value = '';
        renderListe();
    };
}

function renderAnneeSelect() {
    const sel = $('filtre-annee');
    const current = sel.value;
    const annees = [...new Set(store.map(e => e.date.slice(0, 4)))].sort();
    sel.innerHTML = '<option value="">— année —</option>';
    annees.forEach(a => sel.add(new Option(a, a)));
    if (current && annees.includes(current)) sel.value = current;
}

function updateBulkBar() {
    const bar = $('liste-bulk');
    const count = $('bulk-count');
    if (listeSelected.size > 0) {
        bar?.classList.remove('hidden');
        count.textContent = `${listeSelected.size} sélectionné(s)`;
    } else {
        bar?.classList.add('hidden');
    }
}

function renderListe() {
    const moisV = $('filtre-mois').value;
    const anneeV = $('filtre-annee').value;
    const typeV = $('filtre-type').value;
    const catV = $('filtre-categorie').value;
    const depV = $('filtre-departement').value;

    const filtered = store.filter(e => {
        if (moisV && e.date.slice(5, 7) !== moisV) return false;
        if (anneeV && e.date.slice(0, 4) !== anneeV) return false;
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
        empty?.classList.remove('hidden');
        pagination?.classList.add('hidden');
        updateBulkBar();
        updatePaginationUI(totalPages);
        return;
    }
    empty?.classList.add('hidden');
    pagination?.classList.remove('hidden');

    body.innerHTML = pageItems.map(e => {
        const catLabel = CATEGORY_LABEL[e.category] || e.category || '—';
        const typeObj = typesProgramme.find(t => t.id === e.type_programme);
        const typeLabel = typeObj ? typeObj.nom : (type_programme_LABEL[e.type_programme] || e.type_programme || '—');

        return `
        <article class="liste-card" data-id="${esc(e.id)}">
            <div class="liste-card-body">
                <div class="liste-card-meta">
                <time>${esc(frDateShort(e.date))}</time>
                ${catLabel  ? `<span class="badge badge-cat">${esc(catLabel)}</span>`   : ''}
                ${typeLabel ? `<span class="badge badge-type">${esc(typeLabel)}</span>` : ''}
                </div>
                <h3 class="liste-card-title">${esc(e.titre)}</h3>
            </div>
            <button type="button"
                data-id="${esc(e.id)}"
                class="icon-btn edit"
                data-act="edit"
                aria-label="Modifier : ${esc(e.titre)}"
                title="Modifier">
            <span aria-hidden="true">✏️</span>
            </button>
        </article>`;
    }).join('');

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

$('liste-body').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (btn) {
        if (btn.dataset.act === 'edit') {
            const ev = store.find(x => x.id === btn.dataset.id);
            if (ev) openDlg(ev);
        }
        return;
    }
    const card = e.target.closest('article[data-id]');
    if (!card) return;
    const id = card.dataset.id;
    const ev = store.find(x => x.id === id);
    if (ev) openInfoDlg(ev);
});

$('liste-prev').onclick = () => { listePage--; renderListe(); };
$('liste-next').onclick = () => { listePage++; renderListe(); };

/* ---------- Liste : actions groupées ---------- */

$('bulk-del').onclick = async() => {
    const ids = [...listeSelected];
    if (!ids.length) return;
    if (!confirm(`Supprimer ${ids.length} événement(s) ?`)) return;
    try {
        for (const id of ids) await api('DELETE', `programme?id=eq.${id}`);
        store = store.filter(x => !listeSelected.has(x.id));
        listeSelected.clear();
        renderListe();
        cal.refetchEvents();
        renderDeptSelect();
renderTypeSelect();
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
            `<img class="dep-logo" src="static/logo/${esc(d.logo)}" alt="logo">` :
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

function renderDeptSelect() {
    const counts = {};
    departements.forEach(d => counts[d.id] = 0);
    store.forEach(e => {
        (e.departement_ids || []).forEach(id => {
            if (counts[id] !== undefined) counts[id]++;
        });
    });
    const sel = $('filtre-dep-cal');
    sel.innerHTML = departements.map(d =>
        `<option value="${esc(d.id)}">${esc(d.nom)} (${counts[d.id] || 0})</option>`
    ).join('');
    Array.from(sel.options).forEach(o => {
        o.selected = activeDeps.has(o.value);
    });
}

function renderTypeSelect() {
    const counts = {};
    typesProgramme.forEach(t => counts[t.id] = 0);
    store.forEach(e => {
        if (e.type_programme && counts[e.type_programme] !== undefined) counts[e.type_programme]++;
    });
    const sel = $('filtre-type-cal');
    sel.innerHTML = typesProgramme.map(t =>
        `<option value="${esc(t.id)}">${esc(t.nom)} (${counts[t.id] || 0})</option>`
    ).join('');
    Array.from(sel.options).forEach(o => {
        o.selected = activeTypes.has(o.value);
    });
}

function renderFilterIndicator() {
    const box = $('filtre-actif');
    const parts = [];
    if (activeDeps.size > 0 && activeDeps.size < departements.length) {
        parts.push(`${activeDeps.size} département(s)`);
    }
    if (activeTypes.size > 0 && activeTypes.size < typesProgramme.length) {
        parts.push(`${activeTypes.size} type(s)`);
    }
    if (!showFerie) parts.push('hors jours fériés');
    if (parts.length > 0) {
        box.textContent = 'Filtres actifs : ' + parts.join(' · ');
        box.style.display = 'block';
    } else {
        box.style.display = 'none';
    }
}

function renderDeptSelector() {
    $('dep-selector').innerHTML = departements.map(d =>
        `<span class="dep-chip ${selectedDeps.has(d.id) ? 'selected' : ''}" data-id="${esc(d.id)}">${esc(d.nom)}</span>`
    ).join('');
}

function renderTypesList() {
    const c = $('type-list');
    console.log(typesProgramme);
    if (!typesProgramme.length) {
        c.innerHTML = '<div class="empty"><p>Aucun type de programme pour le moment.</p></div>';
        return;
    }
    c.innerHTML = typesProgramme.map(t => `
      <div class="dep-item">
        <div class="dep-info"><strong>${esc(t.nom)}</strong><small>${esc(t.id)}</small></div>
        <div class="dep-actions">
          <button type="button" class="icon-btn edit" data-act="edit" data-id="${esc(t.id)}" title="Modifier">✏️</button>
          <button type="button" class="icon-btn del" data-act="del" data-id="${esc(t.id)}" title="Supprimer">🗑️</button>
        </div>
      </div>`).join('');
}

function renderTypeSelector() {
    const sel = $('type_programme');
    const current = sel.value;
    sel.innerHTML = '<option value="">—</option>';
    typesProgramme.forEach(t => {
        sel.add(new Option(t.nom, t.id));
    });
    if (current && typesProgramme.some(t => t.id === current)) {
        sel.value = current;
    }
}

/* ---------- Départements : événements ---------- */
function onDepCalChange() {
    const sel = $('filtre-dep-cal');
    const ids = Array.from(sel.selectedOptions).map(o => o.value).filter(Boolean);
    activeDeps = new Set(ids);
    cal.refetchEvents();
    renderFilterIndicator();
}
function onTypeCalChange() {
    const sel = $('filtre-type-cal');
    const ids = Array.from(sel.selectedOptions).map(o => o.value).filter(Boolean);
    activeTypes = new Set(ids);
    cal.refetchEvents();
    renderFilterIndicator();
}
$('filtre-dep-cal').addEventListener('change', onDepCalChange);
$('filtre-dep-cal').addEventListener('input', onDepCalChange);
$('dep-all').onclick = () => {
    const sel = $('filtre-dep-cal');
    Array.from(sel.options).forEach(o => o.selected = true);
    activeDeps = new Set(departements.map(d => d.id));
    cal.refetchEvents();
    renderFilterIndicator();
};
$('dep-none').onclick = () => {
    const sel = $('filtre-dep-cal');
    Array.from(sel.options).forEach(o => o.selected = false);
    activeDeps.clear();
    cal.refetchEvents();
    renderFilterIndicator();
};

$('filtre-type-cal').addEventListener('change', onTypeCalChange);
$('filtre-type-cal').addEventListener('input', onTypeCalChange);
$('type-all').onclick = () => {
    const sel = $('filtre-type-cal');
    Array.from(sel.options).forEach(o => o.selected = true);
    activeTypes = new Set(typesProgramme.map(t => t.id));
    cal.refetchEvents();
    renderFilterIndicator();
};
$('type-none').onclick = () => {
    const sel = $('filtre-type-cal');
    Array.from(sel.options).forEach(o => o.selected = false);
    activeTypes.clear();
    cal.refetchEvents();
    renderFilterIndicator();
};
$('filtre-ferie').addEventListener('change', (e) => {
    showFerie = e.target.checked;
    cal.refetchEvents();
    renderFilterIndicator();
});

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
        await api('DELETE', `departement?id=eq.${id}`);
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
        if (editingDepId) await api('PATCH', `departement?id=eq.${editingDepId}`, {
            nom,
            logo
        });
        else await api('POST', 'departement', {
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
        await api('DELETE', `departement?id=eq.${editingDepId}`);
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

/* ---------- Types de programme ---------- */
let editingTypeId = null;

function openTypeDialog(id) {
    const t = typesProgramme.find(x => x.id === id);
    if (!t) return;
    editingTypeId = id;
    $('type-dt').textContent = 'Modifier le type de programme';
    $('type-dt-sub').textContent = 'Modifiez le nom du type de programme.';
    $('type-nom').value = t.nom;
    $('type-del').hidden = false;
    $('type-err').textContent = '';
    $('type-dlg').showModal();
}

async function deleteType(id) {
    if (!confirm('Supprimer ce type de programme ?')) return;
    try {
        await api('DELETE', `type_programme?id=eq.${id}`);
        await loadTypesProgramme();
        loadEvents();
        toast('Type de programme supprimé');
    } catch (e) {
        toast(e.message, true);
    }
}

$('new-type').onclick = () => {
    editingTypeId = null;
    $('type-dt').textContent = 'Nouveau type de programme';
    $('type-dt-sub').textContent = 'Créez un nouveau type de programme.';
    $('type-nom').value = '';
    $('type-del').hidden = true;
    $('type-err').textContent = '';
    $('type-dlg').showModal();
};
$('type-cancel').onclick = () => {
    editingTypeId = null;
    $('type-dlg').close();
};

$('type-form').addEventListener('submit', async(e) => {
    e.preventDefault();
    const nom = $('type-nom').value.trim();
    if (!nom) {
        $('type-err').textContent = 'Le nom est obligatoire.';
        return;
    }
    try {
        if (editingTypeId) await api('PATCH', `type_programme?id=eq.${editingTypeId}`, {
            nom
        });
        else await api('POST', 'type_programme', {
            nom
        });
        $('type-dlg').close();
        editingTypeId = null;
        await loadTypesProgramme();
        loadEvents();
        toast('Type de programme enregistré');
    } catch (x) {
        $('type-err').textContent = x.message;
    }
});

$('type-del').onclick = async() => {
    if (!confirm('Supprimer ce type de programme ?')) return;
    try {
        await api('DELETE', `type_programme?id=eq.${editingTypeId}`);
        $('type-dlg').close();
        editingTypeId = null;
        await loadTypesProgramme();
        loadEvents();
        toast('Type de programme supprimé');
    } catch (x) {
        $('type-err').textContent = x.message;
    }
};

$('type-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'edit') openTypeDialog(btn.dataset.id);
    else deleteType(btn.dataset.id);
});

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
    renderTypeSelector();
    $('type_programme').value = ev.type_programme || '';
    selectedDeps = new Set(ev.departement_ids || []);
    renderDeptSelector();
    $('rec-box')?.classList.toggle('hidden', !!editingEventId);
    resetRecurrence($('date').value);
    $('del').hidden = !editingEventId || bulkEditQueue.length > 0;
    $('dlg').showModal();
}

function openInfoDlg(ev) {
    const props = ev.extendedProps || ev;
    infoEvent = { id: ev.id, ...props };
    const p = props;
    $('info-titre').textContent = p.titre || '—';
    $('info-date').textContent = frDateShort(p.date) || p.date || '—';
    $('info-lieu').textContent = p.lieu || '—';
    $('info-hdebut').textContent = p.heuredebut ? p.heuredebut.slice(0, 5) : '—';
    $('info-hfin').textContent = p.heurefin ? p.heurefin.slice(0, 5) : '—';
    $('info-cat').textContent = p.categoryLabel || p.category || '—';
    $('info-type').textContent = p.type_programmeLabel || p.type_programme || '—';
    $('info-dep').textContent = (p.departement_ids || []).map(id => depById.get(id)?.nom).join(', ') || '—';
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
    departement_ids: [],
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
        await api('DELETE', `programme?id=eq.${infoEvent.id}`);
        store = store.filter(x => x.id !== infoEvent.id);
        infoEvent = null;
        $('info-dlg').close();
        cal.refetchEvents();
        renderDeptSelect();
renderTypeSelect();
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
        let created;
        const base = {
            titre: ev.titre,
            jourferie: ev.jourferie,
            contenu: ev.contenu,
            lieu: ev.lieu,
            heuredebut: ev.heuredebut,
            heurefin: ev.heurefin,
            category: ev.category,
            type_programme: ev.type_programme,
            departement_ids: ev.departements,
        };
        if (isCreation) {
            const dates = expandDates(new Date(dateVal), ev.recurrence);
            const payload = dates.map(d => ({ ...base, date: d }));
            created = await api('POST', 'programme', payload);
        } else {
            created = await api('PATCH', `programme?id=eq.${editingEventId}`, { ...base, date: dateVal });
        }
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
        renderDeptSelect();
renderTypeSelect();
        renderListe();

        if (!bulkEditQueue.length) {
            toast(n > 1 ? `${n} événements créés` : 'Événement enregistré');
            if (isCreation && Array.isArray(created) && created.length > 0) {
                const dates = created.map(item => frDateShort(item.date)).filter(Boolean);
                const sticker = $('confirm-sticker');
                sticker.innerHTML = `<strong>Enregistrement réussi — ${n} événement(s) :</strong><br>${dates.join(', ')}`;
                sticker?.classList.add('show');
                setTimeout(() => sticker?.classList.remove('show'), 5000);
            }
        }
    } catch (x) {
        $('err').textContent = x.message;
    }
});

$('del').onclick = async() => {
    if (!confirm('Supprimer cet événement ?')) return;
    try {
        await api('DELETE', `programme?id=eq.${editingEventId}`);
        store = store.filter(x => x.id !== editingEventId);
        editingEventId = null;
        selectedDeps.clear();
        $('dlg').close();
        cal.refetchEvents();
        renderDeptSelect();
renderTypeSelect();
        toast('Événement supprimé');
    } catch (x) {
        $('err').textContent = x.message;
    }
};

/* ---------- Répétition dynamique ---------- */
const WD = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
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
    $('rec-opts')?.classList.toggle('hidden', f === 'none');
    $('rec-week')?.classList.toggle('hidden', f !== 'weekly');
    $('rec-month')?.classList.toggle('hidden', f !== 'monthly');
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
        if (info.date.getDay() === 6) {
            info.el.style.backgroundColor = 'var(--sabbath)';
        }
        if (ferieDates.has(info.dateStr)) {
            info.el.classList.add('fc-day-ferie');
        }
    },
    dayMaxEvents: true,
    nowIndicator: true,
    eventSources: [{
        events(info, ok) {
            const filtered = store.filter(e => {
                if (activeDeps.size > 0 && activeDeps.size < departements.length && !(e.departement_ids || []).some(id => activeDeps.has(id))) return false;
                if (activeTypes.size > 0 && activeTypes.size < typesProgramme.length && e.type_programme && !activeTypes.has(e.type_programme)) return false;
                if (!showFerie && e.jourferie) return false;
                return true;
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
                        type_programmeLabel: (typesProgramme.find(t => t.id === e.type_programme)?.nom) || e.type_programme,
                        departement_ids: e.departement_ids || [],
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
            departement_ids: [],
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
        $('section-calendrier')?.classList.toggle('hidden', tab.dataset.tab !== 'calendrier');
        $('section-liste')?.classList.toggle('hidden', tab.dataset.tab !== 'liste');
        $('section-configuration')?.classList.toggle('hidden', tab.dataset.tab !== 'configuration');
        if (tab.dataset.tab === 'calendrier') cal.updateSize();
        if (tab.dataset.tab === 'liste') renderListe();
    });
});

/* ---------- Sous-onglets Configuration ---------- */
document.querySelectorAll('.config-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.config-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        $('config-departements')?.classList.toggle('hidden', tab.dataset.config !== 'departements');
        $('config-types')?.classList.toggle('hidden', tab.dataset.config !== 'types');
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
loadDepartements().then(loadTypesProgramme).then(loadEvents).catch(e => {
    $('status').textContent = 'Erreur : ' + e.message;
});
