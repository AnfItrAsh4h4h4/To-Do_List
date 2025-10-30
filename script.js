// script.js — To-Do list com LocalStorage, filtros, editar, remover e acessibilidade
(() => {
  const SELECTORS = {
    form: '#task-form',
    input: '#task-input',
    list: '#task-list',
    remaining: '#remaining-count',
    filters: '.filter',
    clearCompleted: '#clear-completed',
    clearAll: '#clear-all'
  };

  const STORAGE_KEY = 'todoList_v1';

  let tasks = [];
  let activeFilter = 'all';

  // ---------- helpers ----------
  const qs = s => document.querySelector(s);
  const qsa = s => Array.from(document.querySelectorAll(s));
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
    } catch (e) {
      tasks = [];
    }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);

  // ---------- rendering ----------
  function render() {
    const listEl = qs(SELECTORS.list);
    listEl.innerHTML = '';

    const visible = tasks.filter(t => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'active') return !t.done;
      return t.done;
    });

    if (visible.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'task-item';
      empty.innerHTML = `<div class="content" style="color:var(--muted)">Sem tarefas aqui — adicione uma acima ✨</div>`;
      listEl.appendChild(empty);
    } else {
      visible.forEach(task => listEl.appendChild(taskToElement(task)));
    }

    qs(SELECTORS.remaining).textContent = tasks.filter(t => !t.done).length;
    updateFilterUI();
  }

  function updateFilterUI(){
    qsa(SELECTORS.filters).forEach(btn => {
      const f = btn.dataset.filter;
      const active = f === activeFilter;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  // ---------- build task DOM ----------
  function taskToElement(task){
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' completed' : '');
    li.dataset.id = task.id;

    li.innerHTML = `
      <button class="check" aria-label="${task.done ? 'Marcar como não concluída' : 'Marcar como concluída'}" title="${task.done ? 'Desmarcar' : 'Concluir'}">
        ${task.done ? '✓' : ''}
      </button>
      <div class="content" tabindex="0" role="textbox" aria-label="Tarefa: ${escapeHtml(task.text)}">${escapeHtml(task.text)}</div>
      <div class="meta">
        <button class="icon-btn edit" title="Editar tarefa" aria-label="Editar tarefa">✎</button>
        <button class="icon-btn delete" title="Remover tarefa" aria-label="Remover tarefa">🗑</button>
      </div>
    `;

    // events
    const check = li.querySelector('.check');
    const content = li.querySelector('.content');
    const editBtn = li.querySelector('.edit');
    const delBtn = li.querySelector('.delete');

    check.addEventListener('click', () => toggleDone(task.id));
    delBtn.addEventListener('click', () => removeTask(task.id));
    editBtn.addEventListener('click', () => enableEdit(content, task.id));
    content.addEventListener('keydown', e => {
      if (e.key === 'Enter') enableEdit(content, task.id);
    });

    return li;
  }

  // ---------- actions ----------
  function addTask(text){
    const trimmed = text.trim();
    if (!trimmed) return;
    tasks.unshift({ id: uid(), text: trimmed, done: false, createdAt: Date.now() });
    save(); render();
  }

  function toggleDone(id){
    const t = tasks.find(x => x.id === id); if (!t) return;
    t.done = !t.done;
    save(); render();
  }

  function removeTask(id){
    tasks = tasks.filter(t => t.id !== id);
    save(); render();
  }

  function clearCompleted(){
    tasks = tasks.filter(t => !t.done);
    save(); render();
  }

  function clearAll(){
    if (!confirm('Tem certeza que deseja apagar todas as tarefas?')) return;
    tasks = [];
    save(); render();
  }

  function setFilter(filter){
    activeFilter = filter;
    render();
  }

  function enableEdit(contentEl, id){
    const oldText = tasks.find(t => t.id === id)?.text;
    if (oldText === undefined) return;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    input.value = oldText;
    input.style.width = '100%';
    input.style.padding = '6px 8px';
    input.style.borderRadius = '8px';
    input.style.border = '1px solid rgba(255,255,255,0.06)';
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') finishEdit();
      if (e.key === 'Escape') cancelEdit();
    });
    input.addEventListener('blur', finishEdit);

    function finishEdit(){
      const v = input.value.trim();
      if (v) {
        const t = tasks.find(x => x.id === id);
        if (t) t.text = v;
        save();
      } else {
        // se ficar vazio, não salva (ou podemos remover)
      }
      render();
    }
    function cancelEdit(){
      render();
    }

    contentEl.replaceWith(input);
    input.focus();
    input.select();
  }

  // ---------- util ----------
  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
  }

  // ---------- init ----------
  function bind() {
    const form = qs(SELECTORS.form);
    const input = qs(SELECTORS.input);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      addTask(input.value);
      input.value = '';
      input.focus();
    });

    qsa(SELECTORS.filters).forEach(btn => {
      btn.addEventListener('click', () => setFilter(btn.dataset.filter));
    });

    qs(SELECTORS.clearCompleted).addEventListener('click', clearCompleted);
    qs(SELECTORS.clearAll).addEventListener('click', clearAll);

    // keyboard shortcut: "/" para focar no input (quando não em um campo)
    window.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault();
        qs(SELECTORS.input).focus();
      }
    });
  }

  load();
  bind();
  render();
})();
