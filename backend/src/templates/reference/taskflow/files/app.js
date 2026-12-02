const locale = document.documentElement.lang || 'fr';
const copy = {
  fr: { workspace:'Espace de travail', myTasks:'Mes tâches', today:'Aujourd’hui', completed:'Terminées', personalSpace:'Espace personnel', freePlan:'Plan gratuit', overview:'Vue d’ensemble', goodMorning:'BONJOUR', heading:'Garde le cap sur l’essentiel.', intro:'Une vue claire de tes tâches et de tes priorités.', newTask:'Nouvelle tâche', totalTasks:'Tâches ouvertes', dueToday:'À faire aujourd’hui', completedThisWeek:'Terminées', acrossProjects:'Toutes les tâches actives', keepMomentum:'Garde ton rythme', greatProgress:'Beau travail, continue', taskList:'Liste des tâches', taskListHint:'Organise ta journée, une étape à la fois.', searchTasks:'Rechercher une tâche', allTasks:'Toutes', inProgress:'À faire', nothingHere:'Tout est à jour.', emptyHint:'Ajoute une tâche pour commencer.', clearCompleted:'Effacer les tâches terminées', taskDetails:'DÉTAILS', createTask:'Créer une tâche', taskTitle:'Titre', taskTitlePlaceholder:'Ex. Préparer la présentation', project:'Projet', dueDate:'Échéance', priority:'Priorité', normal:'Normale', high:'Haute', cancel:'Annuler', saveTask:'Ajouter la tâche', localNote:'Modèle de démonstration : les tâches sont enregistrées dans ce navigateur. Connecte un backend pour les synchroniser entre appareils.', todayLabel:'Aujourd’hui', overdue:'En retard', noDate:'Sans échéance', taskCount:'tâche(s)', saved:'Tâche ajoutée.' },
  en: { workspace:'Workspace', myTasks:'My tasks', today:'Today', completed:'Completed', personalSpace:'Personal space', freePlan:'Free plan', overview:'Overview', goodMorning:'GOOD MORNING', heading:'Make space for what matters.', intro:'A clear view of your tasks and priorities.', newTask:'New task', totalTasks:'Open tasks', dueToday:'Due today', completedThisWeek:'Completed', acrossProjects:'Across active projects', keepMomentum:'Keep your momentum', greatProgress:'Great progress so far', taskList:'Task list', taskListHint:'Plan your day, one step at a time.', searchTasks:'Search tasks', allTasks:'All tasks', inProgress:'To do', nothingHere:'You’re all caught up.', emptyHint:'Add a task to get started.', clearCompleted:'Clear completed tasks', taskDetails:'DETAILS', createTask:'Create a task', taskTitle:'Title', taskTitlePlaceholder:'e.g. Prepare the presentation', project:'Project', personalProject:'Personal', launchProject:'Launch', dueDate:'Due date', priority:'Priority', normal:'Normal', high:'High', cancel:'Cancel', saveTask:'Add task', localNote:'Starter demo: tasks are saved in this browser. Connect a backend to sync across devices.', todayLabel:'Today', overdue:'Overdue', noDate:'No due date', taskCount:'task(s)', saved:'Task added.' },
  ar: { workspace:'مساحة العمل', myTasks:'مهامي', today:'اليوم', completed:'مكتملة', personalSpace:'مساحة شخصية', freePlan:'الخطة المجانية', overview:'نظرة عامة', goodMorning:'صباح الخير', heading:'ركّز على ما يهم.', intro:'نظرة واضحة على مهامك وأولوياتك.', newTask:'مهمة جديدة', totalTasks:'المهام المفتوحة', dueToday:'مستحقة اليوم', completedThisWeek:'مكتملة', acrossProjects:'في المشاريع النشطة', keepMomentum:'واصل التقدم', greatProgress:'إنجاز رائع', taskList:'قائمة المهام', taskListHint:'نظّم يومك خطوة بخطوة.', searchTasks:'ابحث عن مهمة', allTasks:'كل المهام', inProgress:'قيد التنفيذ', nothingHere:'أنجزت كل شيء حالياً.', emptyHint:'أضف مهمة للبدء.', clearCompleted:'مسح المهام المكتملة', taskDetails:'التفاصيل', createTask:'إنشاء مهمة', taskTitle:'العنوان', taskTitlePlaceholder:'مثال: إعداد العرض التقديمي', project:'المشروع', personalProject:'شخصي', launchProject:'إطلاق', dueDate:'تاريخ الاستحقاق', priority:'الأولوية', normal:'عادية', high:'عالية', cancel:'إلغاء', saveTask:'إضافة المهمة', localNote:'نموذج تجريبي: تُحفظ المهام في هذا المتصفح. اربط خادماً لمزامنتها بين الأجهزة.', todayLabel:'اليوم', overdue:'متأخرة', noDate:'بلا موعد', taskCount:'مهمة', saved:'تمت إضافة المهمة.' },
};
const words = copy[locale] || copy.fr;
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
document.querySelectorAll('[data-i18n]').forEach((element) => { const value = words[element.dataset.i18n]; if (value) element.textContent = value; });
document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => { const value = words[element.dataset.i18nPlaceholder]; if (value) element.placeholder = value; });

const storageKey = 'shark-taskflow-v1';
const day = (offset) => { const date = new Date(); date.setDate(date.getDate() + offset); return date.toISOString().slice(0, 10); };
const seed = [
  { id: crypto.randomUUID(), title: locale === 'en' ? 'Review the launch page' : locale === 'ar' ? 'مراجعة صفحة الإطلاق' : 'Relire la page de lancement', project: 'Lancement', due: day(0), priority: 'high', done: false },
  { id: crypto.randomUUID(), title: locale === 'en' ? 'Send the weekly update' : locale === 'ar' ? 'إرسال التحديث الأسبوعي' : 'Envoyer le point hebdomadaire', project: 'Studio', due: day(0), priority: 'normal', done: false },
  { id: crypto.randomUUID(), title: locale === 'en' ? 'Prepare ideas for the next sprint' : locale === 'ar' ? 'تحضير أفكار للدورة القادمة' : 'Préparer les idées du prochain sprint', project: 'Studio', due: day(2), priority: 'normal', done: false },
  { id: crypto.randomUUID(), title: locale === 'en' ? 'Organize reference files' : locale === 'ar' ? 'تنظيم الملفات المرجعية' : 'Ranger les fichiers de référence', project: 'Personnel', due: day(-1), priority: 'high', done: true },
];
let tasks = seed;
try { const stored = JSON.parse(localStorage.getItem(storageKey) || 'null'); if (Array.isArray(stored)) tasks = stored; } catch { /* iframe preview or disabled storage: keep this session in memory */ }
let filter = 'all';
const $ = (selector) => document.querySelector(selector);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(tasks)); } catch { /* memory-only fallback */ } };
function render() {
  const query = $('#taskSearch').value.trim().toLocaleLowerCase(locale);
  const visible = tasks.filter((task) => {
    if (filter === 'open' && task.done) return false;
    if (filter === 'done' && !task.done) return false;
    if (filter === 'today' && (task.done || task.due !== day(0))) return false;
    return `${task.title} ${task.project}`.toLocaleLowerCase(locale).includes(query);
  });
  $('#taskList').innerHTML = visible.map((task) => `<li class="task-row ${task.done ? 'is-done' : ''}" data-id="${escape(task.id)}"><button class="task-check ${task.done ? 'done' : ''}" type="button" data-action="toggle" aria-label="${task.done ? escape(words.completed) : escape(words.inProgress)}" aria-pressed="${task.done}">${task.done ? '✓' : ''}</button><div class="task-copy"><strong>${escape(task.title)}</strong><small><span class="task-priority ${task.priority === 'high' ? 'high' : ''}"></span>${escape(task.due === day(0) ? words.todayLabel : task.due || words.noDate)} · ${escape(task.project)}</small></div><span class="task-project">${escape(task.project)}</span><button class="task-delete" type="button" data-action="delete" aria-label="×">×</button></li>`).join('');
  const open = tasks.filter((task) => !task.done);
  $('#openCount').textContent = String(open.length);
  $('#navOpenCount').textContent = String(open.length);
  $('#todayCount').textContent = String(open.filter((task) => task.due === day(0)).length);
  $('#doneCount').textContent = String(tasks.filter((task) => task.done).length);
  $('#taskFooter').textContent = `${visible.length} ${words.taskCount}`;
  $('#emptyState').hidden = visible.length > 0;
  $('#taskList').hidden = visible.length === 0;
  $('#clearDoneBtn').hidden = !tasks.some((task) => task.done);
}
const dialog = $('#taskDialog');
$('#todayLabel').textContent = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date());
document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => {
  filter = button.dataset.filter;
  document.querySelectorAll('.filter-button').forEach((item) => item.classList.toggle('active', item.dataset.filter === filter));
  render();
}));
$('#taskSearch').addEventListener('input', render);
$('#taskList').addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]');
  if (!action) return;
  const id = action.closest('[data-id]')?.dataset.id;
  if (action.dataset.action === 'toggle') tasks = tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task);
  if (action.dataset.action === 'delete') tasks = tasks.filter((task) => task.id !== id);
  save(); render();
});
$('#addTaskBtn').addEventListener('click', () => { $('#taskForm').reset(); $('#taskDue').value = day(0); dialog.showModal(); $('#taskTitle').focus(); });
$('#closeTaskDialog').addEventListener('click', () => dialog.close());
$('#cancelTaskBtn').addEventListener('click', () => dialog.close());
$('#taskForm').addEventListener('submit', (event) => {
  event.preventDefault();
  tasks.unshift({ id: crypto.randomUUID(), title: $('#taskTitle').value.trim(), project: $('#taskProject').value, due: $('#taskDue').value, priority: $('#taskPriority').value, done: false });
  save(); render(); dialog.close();
});
$('#clearDoneBtn').addEventListener('click', () => { tasks = tasks.filter((task) => !task.done); save(); render(); });
render();
