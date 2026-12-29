const list = document.querySelector('#task-list');
const form = document.querySelector('#task-form');
const input = document.querySelector('#task-input');
const emptyState = document.querySelector('#empty-state');
const count = document.querySelector('#task-count');
const errorMessage = document.querySelector('#error-message');

document.querySelector('#today').textContent = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric'
}).format(new Date());

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'Something went wrong. Please try again.');
  }
  return response.status === 204 ? null : response.json();
}

function render(tasks) {
  list.replaceChildren();
  emptyState.hidden = tasks.length > 0;
  count.textContent = `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`;

  for (const task of tasks) {
    const row = document.createElement('li');
    row.className = `task-item${task.done ? ' done' : ''}`;

    const toggle = document.createElement('button');
    toggle.className = 'check';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', task.done ? `Mark ${task.title} incomplete` : `Complete ${task.title}`);
    toggle.textContent = task.done ? '✓' : '';
    toggle.addEventListener('click', () => run(() => api(`/api/tasks/${task.id}`, { method: 'PATCH' }).then(refresh)));

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    const remove = document.createElement('button');
    remove.className = 'delete';
    remove.type = 'button';
    remove.setAttribute('aria-label', `Delete ${task.title}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => run(() => api(`/api/tasks/${task.id}`, { method: 'DELETE' }).then(refresh)));

    row.append(toggle, title, remove);
    list.append(row);
  }
}

async function refresh() {
  // Intentional bug: this requests a route the server does not provide.
  render(await api('/api/task-list'));
}

async function run(action) {
  errorMessage.textContent = '';
  try { await action(); } catch (error) { errorMessage.textContent = error.message; }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  run(async () => {
    await api('/api/tasks', { method: 'POST', body: JSON.stringify({ title }) });
    input.value = '';
    input.focus();
    await refresh();
  });
});

run(refresh);
