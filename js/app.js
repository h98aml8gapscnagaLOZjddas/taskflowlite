const $ = (selector) => document.querySelector(selector);
const form = $('#task-form');
const button = form.querySelector('button');
const status = $('#form-status');

let tasks = [];

async function loadTasks() {
  try {
    const response = await fetch('data/tasks.json');
    if (!response.ok) throw new Error();
    tasks = await response.json();
    render();
  } catch {
    $('#load-error').hidden = false;
  }
}

function createElement(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

function createCard(task) {
  const card = createElement('article', '', 'card');
  card.dataset.priority = task.priority;
  card.append(
    createElement('h3', task.title),
    createElement('p', task.description),
    createElement('span', task.category, 'tag'),
    createElement('span', `Prioritet: ${task.priority}`, 'tag priority'),
    createElement('span', `Status: ${task.status}`, 'tag'),
  );
  return card;
}

function render() {
  const text = $('#search').value.trim().toLowerCase();
  const category = $('#filter-category').value;
  const state = $('#filter-status').value;

  const visible = tasks.filter((task) =>
    (task.title.toLowerCase().includes(text) || task.description.toLowerCase().includes(text))
    && (category === '' || task.category === category)
    && (state === '' || task.status === state)
  );

  $('#task-list').replaceChildren(...visible.map(createCard));
  $('#empty-state').hidden = visible.length > 0;
  $('#stat-total').textContent = tasks.length;
  $('#stat-active').textContent = tasks.filter((task) => task.status === 'U toku').length;
  $('#stat-done').textContent = tasks.filter((task) => task.status === 'Završeno').length;
}

function validate(data) {
  const title = [...data.title].length;
  const description = [...data.description].length;
  const errors = {
    title: title < 4 || title > 150 ? 'Naslov mora imati od 4 do 150 karaktera.' : '',
    description: description < 10 || description > 500 ? 'Opis mora imati od 10 do 500 karaktera.' : '',
    category: data.category ? '' : 'Izaberite kategoriju.',
    priority: data.priority ? '' : 'Izaberite prioritet.',
  };

  for (const [name, message] of Object.entries(errors)) {
    $(`[data-error-for="${name}"]`).textContent = message;
    form.elements[name].setAttribute('aria-invalid', message !== '');
  }
  $('[aria-invalid="true"]')?.focus();

  return Object.values(errors).every((message) => message === '');
}

async function addTask(event) {
  event.preventDefault();
  status.textContent = '';

  const data = {
    title: form.elements.title.value.trim(),
    description: form.elements.description.value.trim(),
    category: form.elements.category.value,
    priority: form.elements.priority.value,
  };
  if (!validate(data)) return;

  button.disabled = true;
  try {
    const response = await fetch('api/add_task.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (response.status !== 201) throw new Error(result.error);

    tasks.unshift(result);
    render();
    form.reset();
    status.textContent = 'Zadatak je dodat.';
  } catch {
    status.textContent = 'Greška: zadatak nije sačuvan.';
  }
  button.disabled = false;
}

function resetFilters() {
  $('#search').value = '';
  $('#filter-category').value = '';
  $('#filter-status').value = '';
  render();
}

$('#search').addEventListener('input', render);
$('#filter-category').addEventListener('change', render);
$('#filter-status').addEventListener('change', render);
$('#reset-filters').addEventListener('click', resetFilters);
form.addEventListener('submit', addTask);

loadTasks();
