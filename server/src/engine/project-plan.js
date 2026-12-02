const PLAN_LIMITS = Object.freeze({
  vision: 1800,
  architecture: 2400,
  audience: 12,
  platforms: 6,
  decisions: 24,
  milestones: 20,
  tasksPerMilestone: 10,
  criteriaPerTask: 8,
  questions: 24,
  serializedBytes: 64 * 1024,
});

const MILESTONE_STATUSES = new Set(['planned', 'in_progress', 'blocked', 'completed']);
const TASK_STATUSES = new Set(['planned', 'in_progress', 'blocked', 'completed']);
const PLATFORMS = new Set(['web', 'android-native', 'backend']);

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function cleanList(value, limit, itemLimit, maxLength) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, limit).map((item) => cleanText(item, maxLength)).filter(Boolean);
}

function cleanStatus(value, allowed, fallback = 'planned') {
  return allowed.has(value) ? value : fallback;
}

function cleanId(value, fallback) {
  const id = String(value || '').trim();
  return /^[\w-]{1,80}$/.test(id) ? id : fallback;
}

export function normalizeProjectPlan(input, previous = null) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Le plan du projet doit être un objet.');
  const prior = previous && typeof previous === 'object' ? previous : {};
  const rawPlatforms = Array.isArray(input.platforms) ? input.platforms : (prior.platforms || []);
  const platforms = [...new Set(rawPlatforms.filter((value) => PLATFORMS.has(value)))].slice(0, PLAN_LIMITS.platforms);
  const rawDecisions = Array.isArray(input.decisions) ? input.decisions : (prior.decisions || []);
  const decisions = rawDecisions.slice(0, PLAN_LIMITS.decisions).flatMap((decision, index) => {
    if (!decision || typeof decision !== 'object' || Array.isArray(decision)) return [];
    const title = cleanText(decision.title, 160);
    const rationale = cleanText(decision.rationale, 500);
    return title ? [{ id: cleanId(decision.id, `d${index + 1}`), title, rationale }] : [];
  });
  const rawMilestones = Array.isArray(input.milestones) ? input.milestones : (prior.milestones || []);
  const milestones = rawMilestones.slice(0, PLAN_LIMITS.milestones).flatMap((milestone, index) => {
    if (!milestone || typeof milestone !== 'object' || Array.isArray(milestone)) return [];
    const id = cleanId(milestone.id, `m${index + 1}`);
    const title = cleanText(milestone.title, 160);
    if (!title) return [];
    const rawTasks = Array.isArray(milestone.tasks) ? milestone.tasks : [];
    const tasks = rawTasks.slice(0, PLAN_LIMITS.tasksPerMilestone).flatMap((task, taskIndex) => {
      if (!task || typeof task !== 'object' || Array.isArray(task)) return [];
      const taskTitle = cleanText(task.title, 180);
      if (!taskTitle) return [];
      const evidence = cleanText(task.evidence, 500);
      const requestedStatus = cleanStatus(task.status, TASK_STATUSES);
      return [{
        id: cleanId(task.id, `${id}-t${taskIndex + 1}`),
        title: taskTitle,
        status: requestedStatus === 'completed' && !evidence ? 'in_progress' : requestedStatus,
        acceptanceCriteria: cleanList(task.acceptanceCriteria, PLAN_LIMITS.criteriaPerTask, 0, 240),
        evidence,
      }];
    });
    const requestedMilestoneStatus = cleanStatus(milestone.status, MILESTONE_STATUSES);
    const milestoneCompleted = tasks.length > 0 && tasks.every((task) => task.status === 'completed' && task.evidence);
    return [{
      id,
      title,
      goal: cleanText(milestone.goal, 500),
      status: requestedMilestoneStatus === 'completed' && !milestoneCompleted ? 'in_progress' : requestedMilestoneStatus,
      tasks,
    }];
  });
  const plan = {
    schemaVersion: 1,
    vision: cleanText(input.vision ?? prior.vision, PLAN_LIMITS.vision),
    targetUsers: cleanList(input.targetUsers ?? prior.targetUsers, PLAN_LIMITS.audience, 0, 120),
    platforms,
    architecture: cleanText(input.architecture ?? prior.architecture, PLAN_LIMITS.architecture),
    decisions,
    milestones,
    openQuestions: cleanList(input.openQuestions ?? prior.openQuestions, PLAN_LIMITS.questions, 0, 300),
    updatedAt: Date.now(),
  };
  if (Buffer.byteLength(JSON.stringify(plan)) > PLAN_LIMITS.serializedBytes) throw new Error('Le plan dépasse la taille maximale autorisée. Réduisez le nombre de détails.');
  return plan;
}

export function compactProjectPlan(plan) {
  if (!plan || typeof plan !== 'object') return null;
  return {
    vision: plan.vision || '',
    targetUsers: (plan.targetUsers || []).slice(0, 8),
    platforms: (plan.platforms || []).slice(0, 6),
    architecture: plan.architecture || '',
    decisions: (plan.decisions || []).slice(0, 12).map(({ title, rationale }) => ({ title, rationale })),
    milestones: (plan.milestones || []).slice(0, 16).map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      goal: milestone.goal,
      status: milestone.status,
      tasks: (milestone.tasks || []).slice(0, 10).map(({ id, title, status, acceptanceCriteria, evidence }) => ({ id, title, status, acceptanceCriteria, evidence })),
    })),
    openQuestions: (plan.openQuestions || []).slice(0, 12),
    updatedAt: plan.updatedAt || null,
  };
}

export const projectPlanLimits = PLAN_LIMITS;
