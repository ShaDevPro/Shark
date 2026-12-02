import { useEffect, useMemo, useState } from 'react'
import './App.css'

const copy = {
  fr: {
    pageTitle: 'Flowspace — Espace de travail', metaDescription: 'Un espace de travail moderne pour votre équipe.',
    menu: 'MENU', workspace: 'Espace de travail', workspaceType: 'Équipe', notifications: 'Notifications',
    needHelp: 'Besoin d’aide ?', helpCenter: 'Consultez le centre d’aide', getSupport: 'Contacter le support',
    across: 'Dans votre espace de travail', completedCount: (done, total) => `${done} sur ${total} priorités terminées`,
    week: 'Cette semaine', activityHelp: 'Suivez le rythme de votre équipe.', focusCount: '3 éléments à suivre aujourd’hui.',
    projectsHelp: 'Les projets sur lesquels votre équipe avance.', teamHelp: 'Les personnes qui construisent ensemble.',
    updatedDays: (days) => `Mis à jour il y a ${days} j`, percentComplete: 'terminé', weekdays: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    completedLegend: 'Terminées', createdLegend: 'Créées', taskPanelHelp: 'Les petites étapes font avancer les projets.', recentHelp: 'Les derniers projets de votre équipe.',
    teamRoles: ['Designer produit', 'Responsable ingénierie', 'Chef de produit', 'Chercheuse UX'], moreOptions: 'Plus d’options',
    nav: ['Vue d’ensemble', 'Mes tâches', 'Projets', 'Équipe'], greeting: 'Bonjour, Alex',
    sub: 'Voici le rythme de votre espace cette semaine.', active: 'Projets actifs', due: 'Tâches terminées', team: 'Membres',
    activity: 'Activité de la semaine', focus: 'À suivre aujourd’hui', projects: 'Projets récents', tasks: 'Mes priorités',
    all: 'Tout voir', newTask: 'Nouvelle tâche', search: 'Rechercher', overview: 'Vue d’ensemble',
    projectNames: ['Refonte du site', 'Application mobile', 'Campagne de lancement'],
    projectTypes: ['Site web', 'Application', 'Marketing'], projectStatus: ['En cours', 'En revue', 'Planifié'],
    taskNames: ['Valider la nouvelle page d’accueil', 'Réunir les retours du prototype', 'Préparer le point d’équipe'],
    today: 'Aujourd’hui', tomorrow: 'Demain', later: 'Cette semaine',
    navTitles: ['Votre espace de travail', 'Vos tâches', 'Vos projets', 'Votre équipe'],
    done: 'Terminée', markDone: 'Marquer comme terminée', lang: 'Langue', noTasks: 'Tout est à jour. Ajoutez une tâche pour commencer.',
    searchPlaceholder: 'Filtrer les tâches…', noSearchResults: 'Aucune tâche ne correspond à cette recherche.', metricMonth: '+1 ce mois-ci',
    tagline: 'Votre équipe, en harmonie', noNotifications: 'Aucune nouvelle notification pour le moment.', helpMessage: 'Le centre d’aide sera bientôt disponible.', supportMessage: 'Le contact du support sera bientôt disponible.', optionsMessage: 'Aucune option supplémentaire pour le moment.',
  },
  en: {
    pageTitle: 'Flowspace — Team workspace', metaDescription: 'A modern workspace for your team.',
    menu: 'MENU', workspace: 'Workspace', workspaceType: 'Team space', notifications: 'Notifications',
    needHelp: 'Need a hand?', helpCenter: 'Visit the help center', getSupport: 'Get support',
    across: 'Across your workspace', completedCount: (done, total) => `${done} of ${total} priorities done`,
    week: 'This week', activityHelp: 'Keep an eye on your team’s momentum.', focusCount: 'You have 3 things to focus on.',
    projectsHelp: 'Everything your team is building.', teamHelp: 'People making great things together.',
    updatedDays: (days) => `Updated ${days}d ago`, percentComplete: 'complete', weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    completedLegend: 'Completed', createdLegend: 'Created', taskPanelHelp: 'Small steps move the work forward.', recentHelp: 'Recent work from your team.',
    teamRoles: ['Product designer', 'Engineering lead', 'Product manager', 'UX researcher'], moreOptions: 'More options',
    nav: ['Overview', 'My tasks', 'Projects', 'Team'], greeting: 'Good morning, Alex',
    sub: 'Here’s the pace of your workspace this week.', active: 'Active projects', due: 'Tasks completed', team: 'Team members',
    activity: 'Weekly activity', focus: 'On your plate today', projects: 'Recent projects', tasks: 'My priorities',
    all: 'View all', newTask: 'New task', search: 'Search', overview: 'Overview',
    projectNames: ['Website refresh', 'Mobile companion', 'Launch campaign'],
    projectTypes: ['Website', 'Application', 'Marketing'], projectStatus: ['In progress', 'In review', 'Planned'],
    taskNames: ['Approve the new home page', 'Collect prototype feedback', 'Prepare the team check-in'],
    today: 'Today', tomorrow: 'Tomorrow', later: 'This week',
    navTitles: ['Your workspace', 'Your tasks', 'Your projects', 'Your team'],
    done: 'Completed', markDone: 'Mark as complete', lang: 'Language', noTasks: 'You’re all caught up. Add a task to get started.',
    searchPlaceholder: 'Filter tasks…', noSearchResults: 'No tasks match this search.', metricMonth: '+1 this month',
    tagline: 'Your team, in sync', noNotifications: 'No new notifications right now.', helpMessage: 'The help center will be available soon.', supportMessage: 'Support contact will be available soon.', optionsMessage: 'There are no additional options right now.',
  },
  ar: {
    pageTitle: 'Flowspace — مساحة العمل', metaDescription: 'مساحة عمل عصرية لفريقك.',
    menu: 'القائمة', workspace: 'مساحة العمل', workspaceType: 'فريق العمل', notifications: 'الإشعارات',
    needHelp: 'هل تحتاج إلى مساعدة؟', helpCenter: 'تفضل بزيارة مركز المساعدة', getSupport: 'تواصل مع الدعم',
    across: 'في مساحة العمل', completedCount: (done, total) => `${done} من أصل ${total} أولويات مكتملة`,
    week: 'هذا الأسبوع', activityHelp: 'تابع وتيرة تقدم فريقك.', focusCount: 'لديك ٣ أمور تركز عليها اليوم.',
    projectsHelp: 'كل ما يعمل فريقك على إنجازه.', teamHelp: 'الأشخاص الذين ينجزون معاً.',
    updatedDays: (days) => `تم التحديث قبل ${days} أيام`, percentComplete: 'مكتمل', weekdays: ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'],
    completedLegend: 'مكتملة', createdLegend: 'أُنشئت', taskPanelHelp: 'الخطوات الصغيرة تحرك العمل إلى الأمام.', recentHelp: 'أحدث أعمال فريقك.',
    teamRoles: ['مصممة منتجات', 'قائد هندسي', 'مدير منتجات', 'باحثة تجربة المستخدم'], moreOptions: 'خيارات إضافية',
    nav: ['نظرة عامة', 'مهامي', 'المشاريع', 'الفريق'], greeting: 'صباح الخير، أليكس',
    sub: 'إليك وتيرة مساحة العمل هذا الأسبوع.', active: 'المشاريع النشطة', due: 'المهام المكتملة', team: 'أعضاء الفريق',
    activity: 'نشاط الأسبوع', focus: 'أولويات اليوم', projects: 'المشاريع الأخيرة', tasks: 'أولوياتي',
    all: 'عرض الكل', newTask: 'مهمة جديدة', search: 'بحث', overview: 'نظرة عامة',
    projectNames: ['تحديث الموقع', 'تطبيق الهاتف', 'حملة الإطلاق'],
    projectTypes: ['موقع ويب', 'تطبيق', 'تسويق'], projectStatus: ['قيد التنفيذ', 'قيد المراجعة', 'مخطط'],
    taskNames: ['اعتماد الصفحة الرئيسية الجديدة', 'جمع آراء النموذج الأولي', 'التحضير لاجتماع الفريق'],
    today: 'اليوم', tomorrow: 'غداً', later: 'هذا الأسبوع',
    navTitles: ['مساحة العمل', 'مهامك', 'مشاريعك', 'فريقك'],
    done: 'مكتملة', markDone: 'وضع علامة مكتملة', lang: 'اللغة', noTasks: 'كل شيء محدث. أضف مهمة للبدء.',
    searchPlaceholder: 'تصفية المهام…', noSearchResults: 'لا توجد مهام تطابق هذا البحث.', metricMonth: '+١ هذا الشهر',
    tagline: 'فريقك يعمل بتناغم', noNotifications: 'لا توجد إشعارات جديدة الآن.', helpMessage: 'سيكون مركز المساعدة متاحاً قريباً.', supportMessage: 'سيكون التواصل مع الدعم متاحاً قريباً.', optionsMessage: 'لا توجد خيارات إضافية الآن.',
  },
}

const initialTasks = [
  { id: 1, title: 'taskNames.0', time: 'today', color: 'indigo', complete: false },
  { id: 2, title: 'taskNames.1', time: 'tomorrow', color: 'teal', complete: false },
  { id: 3, title: 'taskNames.2', time: 'later', color: 'amber', complete: true },
]

function Icon({ name, size = 18 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    chevron: <><path d="m9 18 6-6-6-6"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function App() {
  const [locale, setLocale] = useState(import.meta.env.VITE_SHARK_LOCALE || 'fr')
  const [activeNav, setActiveNav] = useState(0)
  const [tasks, setTasks] = useState(initialTasks)
  const [taskQuery, setTaskQuery] = useState('')
  const [notice, setNotice] = useState('')
  const t = copy[locale] || copy.fr
  const completed = tasks.filter((task) => task.complete).length
  const progress = Math.round((completed / Math.max(1, tasks.length)) * 100)
  const number = new Intl.NumberFormat(locale)
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : locale === 'en' ? 'en-US' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
    document.title = t.pageTitle
    const description = document.querySelector('meta[name="description"]')
    if (description) description.content = t.metaDescription
  }, [locale])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const navTitle = t.navTitles[activeNav]
  const localizedTasks = useMemo(() => tasks.map((task) => ({ ...task, label: task.title.startsWith('taskNames.') ? t.taskNames[Number(task.title.split('.')[1])] : task.title })), [tasks, t])
  const visibleTasks = localizedTasks.filter((task) => task.label.toLocaleLowerCase(locale).includes(taskQuery.trim().toLocaleLowerCase(locale)))
  const addTask = () => setTasks((current) => [...current, { id: Date.now(), title: t.newTask, time: 'later', color: 'violet', complete: false }])
  const toggleTask = (id) => setTasks((current) => current.map((task) => task.id === id ? { ...task, complete: !task.complete } : task))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">F</span><span>Flowspace</span></div>
        <div className="workspace-switch"><span className="workspace-avatar">A</span><span className="workspace-copy"><b>Acme Studio</b><small>{t.workspaceType}</small></span><Icon name="chevron" size={15}/></div>
        <p className="nav-label">{t.menu}</p>
        <nav className="main-nav" aria-label={t.workspace}>
          {t.nav.map((label, index) => <button key={label} className={`nav-item ${activeNav === index ? 'active' : ''}`} onClick={() => setActiveNav(index)}><Icon name={['grid', 'check', 'layers', 'users'][index]}/><span>{label}</span>{index === 1 && <span className="nav-count">{tasks.filter((task) => !task.complete).length}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom"><div className="help-card"><span className="help-symbol">✳</span><b>{t.needHelp}</b><span>{t.helpCenter}</span><button type="button" onClick={() => setNotice(t.supportMessage)}>{t.getSupport} <Icon name="arrow" size={14}/></button></div><div className="profile"><div className="avatar avatar-indigo">AM</div><div className="profile-copy"><b>Alex Morgan</b><small>{t.teamRoles[0]}</small></div><button type="button" className="icon-button" aria-label={t.moreOptions} onClick={() => setNotice(t.optionsMessage)}><Icon name="dots"/></button></div></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs">{t.workspace} <Icon name="chevron" size={14}/> <span>{t.nav[activeNav]}</span></div><div className="topbar-actions"><label className="language-control"><span className="sr-only">{t.lang}</span><select value={locale} onChange={(event) => setLocale(event.target.value)}><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option></select></label><button className="icon-button notification-button" aria-label={t.notifications} onClick={() => setNotice(t.noNotifications)}><Icon name="bell"/></button><div className="avatar avatar-photo">AM</div></div></header>

        <div className="page-wrap">
          <section className="welcome-row"><div><p className="eyebrow">{date} <span className="live-dot"/></p><h1>{activeNav === 0 ? t.greeting : navTitle}</h1><p className="page-subtitle">{t.sub}</p></div><button className="primary-button" onClick={addTask}><Icon name="plus" size={17}/>{t.newTask}</button></section>

          <section className="metrics-grid" aria-label={t.workspace}>
            <article className="metric-card"><div className="metric-top"><span>{t.active}</span><span className="metric-icon purple"><Icon name="layers"/></span></div><div className="metric-value">12 <span className="metric-change positive">+2.4%</span></div><div className="metric-foot">{t.across}</div></article>
            <article className="metric-card"><div className="metric-top"><span>{t.due}</span><span className="metric-icon blue"><Icon name="check"/></span></div><div className="metric-value">{progress}<small>%</small> <span className="metric-change positive">+8.1%</span></div><div className="metric-foot">{t.completedCount(completed, tasks.length)}</div></article>
            <article className="metric-card"><div className="metric-top"><span>{t.team}</span><span className="metric-icon green"><Icon name="users"/></span></div><div className="metric-value">{number.format(8)} <span className="metric-change neutral">{t.metricMonth}</span></div><div className="metric-foot"><div className="avatar-stack"><span className="mini-avatar indigo">AM</span><span className="mini-avatar peach">JD</span><span className="mini-avatar mint">SK</span><span className="mini-avatar more">+5</span></div></div></article>
          </section>

          {activeNav === 1 ? <section className="panel task-panel"><div className="panel-heading"><div><h2>{t.tasks}</h2><p>{t.taskPanelHelp}</p></div><button className="primary-button" onClick={addTask}><Icon name="plus" size={15}/>{t.newTask}</button></div><label className="search-control"><Icon name="search" size={15}/><span className="sr-only">{t.search}</span><input value={taskQuery} onChange={(event) => setTaskQuery(event.target.value)} placeholder={t.searchPlaceholder}/></label><div className="task-list">{visibleTasks.map((task) => <label key={task.id} className="task-row"><input type="checkbox" checked={task.complete} onChange={() => toggleTask(task.id)} aria-label={task.complete ? t.done : t.markDone}/><span className={`task-title ${task.complete ? 'completed' : ''}`}>{task.label}</span><span className="task-date"><Icon name="calendar" size={13}/>{t[task.time]}</span></label>)}{visibleTasks.length === 0 && <p className="empty-state">{taskQuery ? t.noSearchResults : t.noTasks}</p>}</div></section>
            : activeNav === 2 ? <section className="panel projects-panel"><div className="panel-heading"><div><h2>{t.projects}</h2><p>{t.projectsHelp}</p></div><button className="text-button" onClick={addTask}>{t.newTask}<Icon name="arrow" size={15}/></button></div><div className="project-grid">{t.projectNames.map((name, index) => <article className="project-tile" key={name}><div className={`project-symbol project-symbol-${index}`}><Icon name={['layers', 'grid', 'calendar'][index]}/></div><span className="project-status">{t.projectStatus[index]}</span><h3>{name}</h3><p>{t.projectTypes[index]} · {t.updatedDays(index + 1)}</p><div className="project-progress"><span style={{ width: `${[72, 48, 26][index]}%` }}/></div><div className="project-tile-foot"><span>{[72, 48, 26][index]}% {t.percentComplete}</span><div className="mini-avatar indigo">AM</div></div></article>)}</div></section>
            : activeNav === 3 ? <section className="panel team-panel"><div className="panel-heading"><div><h2>{t.navTitles[3]}</h2><p>{t.teamHelp}</p></div></div><div className="team-grid">{[['Alex Morgan','AM','indigo'],['Jamie Diaz','JD','peach'],['Sam Kim','SK','mint'],['Taylor Reed','TR','lavender']].map(([name,initials,color], index) => <article className="team-card" key={name}><div className={`avatar avatar-${color}`}>{initials}</div><div><b>{name}</b><span>{t.teamRoles[index]}</span></div><button className="icon-button" aria-label={t.moreOptions}><Icon name="dots"/></button></article>)}</div></section>
            : <div className="content-grid">
                <section className="panel activity-panel"><div className="panel-heading"><div><h2>{t.activity}</h2><p>{t.activityHelp}</p></div><span className="select-button">{t.week}</span></div><div className="chart-legend"><span><i className="legend-dot indigo-dot"/>{t.completedLegend}</span><span><i className="legend-dot pale-dot"/>{t.createdLegend}</span></div><div className="chart"><div className="chart-y">{[40,30,20,10,0].map((value) => <span key={value}>{number.format(value)}</span>)}</div><div className="chart-area"><div className="chart-grid-lines"><i/><i/><i/><i/><i/></div><svg viewBox="0 0 620 205" preserveAspectRatio="none" role="img" aria-label={t.activity}><defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7469ef" stopOpacity=".2"/><stop offset="1" stopColor="#7469ef" stopOpacity="0"/></linearGradient></defs><path d="M0 162 C45 152 53 116 102 125 S164 146 207 101 S270 113 310 89 S369 105 413 67 S475 90 516 52 S573 67 620 27 L620 205 L0 205Z" fill="url(#chart-fill)"/><path d="M0 162 C45 152 53 116 102 125 S164 146 207 101 S270 113 310 89 S369 105 413 67 S475 90 516 52 S573 67 620 27" fill="none" stroke="#6658e8" strokeWidth="3" strokeLinecap="round"/><circle cx="413" cy="67" r="5" fill="white" stroke="#6658e8" strokeWidth="3"/></svg><div className="chart-x">{t.weekdays.map((day) => <span key={day}>{day}</span>)}</div></div></div></section>
                <section className="panel focus-panel"><div className="panel-heading"><div><h2>{t.focus}</h2><p>{t.focusCount}</p></div><button className="icon-button" aria-label={t.moreOptions} onClick={() => setNotice(t.optionsMessage)}><Icon name="dots"/></button></div><div className="focus-list">{localizedTasks.slice(0, 3).map((task) => <button key={task.id} className="focus-item" onClick={() => toggleTask(task.id)}><span className={`focus-indicator ${task.color} ${task.complete ? 'is-complete' : ''}`}>{task.complete && <Icon name="check" size={13}/>}</span><span className={`focus-text ${task.complete ? 'completed' : ''}`}><b>{task.label}</b><small><Icon name="clock" size={13}/>{t[task.time]}</small></span><Icon name="chevron" size={15}/></button>)}</div><button className="panel-link" onClick={() => setActiveNav(1)}>{t.all}<Icon name="arrow" size={14}/></button></section>
                <section className="panel task-panel"><div className="panel-heading"><div><h2>{t.tasks}</h2><p>{t.taskPanelHelp}</p></div><label className="search-control"><Icon name="search" size={15}/><span className="sr-only">{t.search}</span><input value={taskQuery} onChange={(event) => setTaskQuery(event.target.value)} placeholder={t.searchPlaceholder}/></label></div><div className="task-list">{visibleTasks.map((task) => <label key={task.id} className="task-row"><input type="checkbox" checked={task.complete} onChange={() => toggleTask(task.id)} aria-label={task.complete ? t.done : t.markDone}/><span className={`task-title ${task.complete ? 'completed' : ''}`}>{task.label}</span><span className="task-date"><Icon name="calendar" size={13}/>{t[task.time]}</span></label>)}{visibleTasks.length === 0 && <p className="empty-state">{taskQuery ? t.noSearchResults : t.noTasks}</p>}</div><button className="panel-link" onClick={addTask}><Icon name="plus" size={15}/>{t.newTask}</button></section>
                <section className="panel projects-panel"><div className="panel-heading"><div><h2>{t.projects}</h2><p>{t.recentHelp}</p></div><button className="text-button" onClick={() => setActiveNav(2)}>{t.all}<Icon name="arrow" size={15}/></button></div><div className="project-list">{t.projectNames.map((name, index) => <button className="project-row" key={name} onClick={() => setActiveNav(2)}><span className={`project-symbol project-symbol-${index}`}><Icon name={['layers', 'grid', 'calendar'][index]} size={16}/></span><span className="project-name"><b>{name}</b><small>{t.projectTypes[index]}</small></span><span className={`status-pill status-${index}`}>{t.projectStatus[index]}</span><span className="row-progress"><i style={{ width: `${[72, 48, 26][index]}%` }}/></span><Icon name="chevron" size={15}/></button>)}</div></section>
              </div>}

          <footer className="page-footer"><span>Flowspace · {t.tagline}</span><span>© {new Date().getFullYear()} Acme Studio</span></footer>
        </div>
      </main>
      {notice && <div className="toast" role="status" aria-live="polite">{notice}</div>}
    </div>
  )
}

export default App
