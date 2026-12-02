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
            'Content-Type': 'application/json'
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
let editingDepId = null;
let cal = null;

const TYPE_LABEL = {
    eglise_locale: 'Église locale',
    district: 'District',
    federation: 'Fédération',
    mondiale: 'Mondiale'
};
const TYPE_COLOR = {
    eglise_locale: '#0f766e',
    district: '#2563eb',
    federation: '#7c3aed',
    mondiale: '#d97706'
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
    } catch (e) {
        $('status').textContent = 'Erreur départements : ' + e.message;
        toast('Erreur chargement départements', true);
    }
}

async function loadEvents() {
    try {
        store = await api('GET', '/api/events');
        cal.refetchEvents();
        toast(`${store.length} événement(s) chargé(s)`);
    } catch (e) {
        $('status').textContent = 'Erreur événements : ' + e.message;
        toast('Erreur chargement événements', true);
    }
}

/* ---------- Départements : rendu ---------- */
function renderDeptList() {
    const c = $('dep-list');
    if (!departements.length) {
        c.innerHTML = '<div class="empty"><p>Aucun département pour le moment.</p></div>';
        return;
    }
    c.innerHTML = departements.map(d => {
        const logo = d.logo ?
            `<img class="dep-logo" src="${esc(d.logo)}" alt="logo">` :
            `<div class="dep-logo">${esc((d.nom || '?')[0])}</div>`;
        return `
      <div class="dep-item">
        ${logo}
        <div class="dep-info"><strong>${esc(d.nom)}</strong><small>${esc(d.id)}</small></div>
        <div class="dep-actions">
          <button type="button" class="pri sm" data-act="edit" data-id="${esc(d.id)}">Modifier</button>
          <button type="button" class="dng sm" data-act="del" data-id="${esc(d.id)}">Supprimer</button>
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
    $('dep-chips').innerHTML = departements.map(d => `
    <label class="chip ${activeDeps.has(d.id) ? 'selected' : ''}">
      <input type="checkbox" data-d="${esc(d.id)}" ${activeDeps.has(d.id) ? 'checked' : ''}>
      ${esc(d.nom)}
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
const syncCount = () => $('count-row').classList.toggle('hidden', $('preset').value === 'none');
$('preset').onchange = syncCount;

function openDlg(ev) {
    editingEventId = ev.id || null;
    $('err').textContent = '';
    $('dt').textContent = editingEventId ? "Modifier l'événement" : 'Nouvel événement';
    $('dt-sub').textContent = editingEventId ? 'Modifiez les détails ci-dessous.' : 'Créez un nouvel événement.';
    $('title').value = ev.titre || '';
    $('contenu').value = ev.contenu || '';
    $('date').value = ev.date || '';
    $('heure').value = ev.heure ? ev.heure.slice(0, 5) : '';
    $('allday').checked = !ev.heure;
    $('heure').disabled = !ev.heure;
    $('lieu').value = ev.lieu || '';
    $('type').value = ev.type || 'eglise_locale';
    selectedDeps = new Set((ev.departements || []).map(d => d.id));
    renderDeptSelector();
    $('preset').value = 'none';
    $('count').value = 12;
    syncCount();
    $('del').hidden = !editingEventId;
    $('dlg').showModal();
}

$('new').onclick = () => openDlg({
    id: null,
    titre: '',
    contenu: '',
    date: new Date().toISOString().slice(0, 10),
    heure: '',
    lieu: '',
    type: 'eglise_locale',
    departements: [],
});

$('cancel').onclick = () => {
    editingEventId = null;
    selectedDeps.clear();
    $('dlg').close();
};

$('allday').onchange = () => {
    if ($('allday').checked) {
        $('heure').value = '';
        $('heure').disabled = true;
    } else $('heure').disabled = false;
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
        heure: $('allday').checked ? null : ($('heure').value || null),
        lieu: $('lieu').value.trim(),
        type: $('type').value,
        departements: Array.from(selectedDeps),
        preset: $('preset').value,
        count: parseInt($('count').value || '12', 10),
    };
    if (!ev.titre || !ev.type) {
        $('err').textContent = 'Titre et type sont obligatoires.';
        return;
    }
    try {
        const created = editingEventId ?
            await api('PUT', `/api/events/${editingEventId}`, ev) :
            await api('POST', '/api/events', ev);
        (Array.isArray(created) ? created : [created]).forEach(item => {
            const i = store.findIndex(x => x.id === item.id);
            if (i >= 0) store[i] = item;
            else store.push(item);
        });
        editingEventId = null;
        selectedDeps.clear();
        $('dlg').close();
        cal.refetchEvents();
        toast('Événement enregistré');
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
        toast('Événement supprimé');
    } catch (x) {
        $('err').textContent = x.message;
    }
};

/* ---------- Calendrier ---------- */
cal = new FullCalendar.Calendar($('cal'), {
    locale: 'fr',
    firstDay: 1,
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
    dayMaxEvents: true,
    nowIndicator: true,
    events(info, ok) {
        const filtered = store.filter(e => {
            if (activeDeps.size === 0) return true;
            return (e.departements || []).some(d => activeDeps.has(d.id));
        });
        ok(filtered.map(e => {
            const color = TYPE_COLOR[e.type] || TYPE_COLOR.eglise_locale;
            return {
                id: e.id,
                title: e.titre,
                start: e.heure ? `${e.date}T${e.heure}` : e.date,
                allDay: !e.heure,
                backgroundColor: color,
                borderColor: color,
                extendedProps: {
                    titre: e.titre,
                    contenu: e.contenu,
                    date: e.date,
                    heure: e.heure,
                    lieu: e.lieu,
                    type: e.type,
                    typeLabel: TYPE_LABEL[e.type] || e.type,
                    departements: e.departements || [],
                },
            };
        }));
    },
    dateClick(i) {
        openDlg({
            id: null,
            titre: '',
            contenu: '',
            date: i.dateStr.slice(0, 10),
            heure: '',
            lieu: '',
            type: 'eglise_locale',
            departements: [],
        });
    },
    eventClick(i) {
        openDlg({...i.event.extendedProps,
            id: i.event.id
        });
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
        if (tab.dataset.tab === 'calendrier') cal.updateSize();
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