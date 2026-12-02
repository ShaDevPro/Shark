import { api } from './api.js';
import { t } from './i18n.js?v=20261202-11';

const $ = (selector, root = document) => root.querySelector(selector);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createNativeEmulatorController({ onElementSelected = () => {}, onError = () => {} } = {}) {
  const root = $('#nativePreviewCard');
  if (!root) return { update() {}, dispose() {} };

  const startButton = $('#emulatorStartBtn', root);
  const startButtonLabel = $('span', startButton);
  const installButton = $('#emulatorInstallBtn', root);
  const selectButton = $('#emulatorSelectBtn', root);
  const refreshButton = $('#emulatorRefreshBtn', root);
  const stopButton = $('#emulatorStopBtn', root);
  const profileButtons = [...root.querySelectorAll('[data-emulator-profile]')];
  const orientationButton = $('#emulatorOrientationBtn', root);
  const orientationLabel = $('#emulatorOrientationLabel', root);
  const scaleInput = $('#emulatorScaleInput', root);
  const scaleValue = $('#emulatorScaleValue', root);
  const viewport = $('#emulatorViewport', root);
  const workspace = $('#emulatorWorkspace', root);
  const scaleSlot = $('#emulatorDeviceScaleSlot', root);
  const buildLogPanel = $('#emulatorBuildLogPanel', root);
  const buildLogList = $('#emulatorBuildLogList', root);
  const buildLogEmpty = $('#emulatorBuildLogEmpty', root);
  const buildLogStatus = $('#emulatorLogStatus', root);
  const buildLogOperation = $('#emulatorLogOperation', root);
  const buildLogLineCount = $('#emulatorLogLineCount', root);
  const logcatPanel = $('#emulatorLogcatPanel', root);
  const logcatList = $('#emulatorLogcatList', root);
  const logcatEmpty = $('#emulatorLogcatEmpty', root);
  const logcatStatus = $('#emulatorLogcatStatus', root);
  const logcatTagInput = $('#emulatorLogcatTag', root);
  const logcatTagLabel = $('#emulatorLogcatTagLabel', root);
  const logcatLineCount = $('#emulatorLogcatLineCount', root);
  const logcatRefreshButton = $('#emulatorLogcatRefreshBtn', root);
  const logcatCopyButton = $('#emulatorLogcatCopyBtn', root);
  const cleanButton = $('#emulatorCleanBtn', root);
  const syncButton = $('#emulatorSyncBtn', root);
  const rebuildButton = $('#emulatorRebuildBtn', root);
  const resolutionLabel = $('#emulatorResolution', root);
  const displayNote = $('#emulatorDisplayNote', root);
  const image = $('#emulatorScreen', root);
  const deviceFrame = $('#emulatorDeviceFrame', root);
  const deviceRail = $('#emulatorDeviceRail', root);
  const placeholder = $('#emulatorPlaceholder', root);
  const licenseRow = $('#emulatorLicenseRow', root);
  const licenseAccept = $('#emulatorLicenseAccept', root);
  const message = $('#emulatorMessage', root);
  const progressWrap = $('#emulatorProgressWrap', root);
  const progressStage = $('#emulatorProgressStage', root);
  const progressValue = $('#emulatorProgressValue', root);
  const progressBar = $('#emulatorProgressBar', root);
  const stateBadge = $('#emulatorState', root);
  const screenLoading = $('#emulatorScreenLoading', root);

  let projectId = '';
  let enabled = false;
  let busy = false;
  let remoteBusy = false;
  let running = false;
  let starting = false;
  let startRequested = false;
  let installBusy = false;
  let licensesRequired = false;
  let canPrepare = true;
  let sdkFound = true;
  let selectionMode = false;
  let statusTimer = 0;
  let screenTimer = 0;
  let logcatTimer = 0;
  let logcatTagTimer = 0;
  let currentObjectUrl = '';
  let screenErrorSource = '';
  let screenshotInFlight = false;
  let screenshotQueued = false;
  let pointerStart = null;
  let messageSource = '';
  let messageIsError = false;
  let statusErrorSource = '';
  let currentOperationLogJobId = '';
  let latestOperationLogJob = null;
  let logcatInFlight = false;
  let latestLogcatLines = [];
  let logcatStatusKey = 'En attente';
  let latestLogcatTag = '';
  let logcatEmptyKey = 'Démarrez l’émulateur pour charger Logcat.';
  let progressSource = '';
  let progressPercent = 0;
  let latestStatus = {};
  let formFactor = 'phone';
  let orientation = 'portrait';
  let deviceScale = 100;
  let appliedDisplayKey = '';
  let displayApplying = false;

  const displayProfiles = {
    phone: { width: 1080, height: 1920 },
    tablet: { width: 1600, height: 2560 },
    tv: { width: 1080, height: 1920 },
  };

  function displayKey(id = projectId) { return `${id}:${formFactor}:${orientation}`; }

  function persistDisplayPreferences() {
    if (!projectId) return;
    try {
      localStorage.setItem(`shark:android-display:${projectId}`, JSON.stringify({ formFactor, orientation, deviceScale }));
    } catch { /* preview preferences are optional when storage is unavailable */ }
  }

  function restoreDisplayPreferences(id) {
    formFactor = 'phone';
    orientation = 'portrait';
    deviceScale = 100;
    try {
      const saved = JSON.parse(localStorage.getItem(`shark:android-display:${id}`) || '{}');
      if (['phone', 'tablet', 'tv'].includes(saved.formFactor)) formFactor = saved.formFactor;
      if (['portrait', 'landscape'].includes(saved.orientation)) orientation = saved.orientation;
      if (Number.isFinite(Number(saved.deviceScale))) deviceScale = Math.max(70, Math.min(300, Number(saved.deviceScale)));
    } catch { /* use the phone portrait defaults */ }
    if (formFactor === 'tv') orientation = 'landscape';
  }

  function renderDisplayControls() {
    deviceFrame.dataset.formFactor = formFactor;
    deviceFrame.dataset.orientation = orientation;
    workspace.dataset.formFactor = formFactor;
    applyDeviceScale();
    profileButtons.forEach((button) => {
      const selected = button.dataset.emulatorProfile === formFactor;
      button.setAttribute('aria-pressed', String(selected));
      button.disabled = isBusy() || displayApplying;
    });
    orientationButton.disabled = isBusy() || displayApplying || formFactor === 'tv';
    orientationLabel.textContent = t(orientation === 'landscape' ? 'Paysage' : 'Portrait');
    orientationButton.setAttribute('aria-label', `${t('Basculer l’orientation')} — ${t(orientation === 'landscape' ? 'Paysage' : 'Portrait')}`);
    scaleInput.value = String(deviceScale);
    scaleValue.textContent = `${deviceScale}%`;
    const preset = displayProfiles[formFactor];
    const width = orientation === 'landscape' ? preset.height : preset.width;
    const height = orientation === 'landscape' ? preset.width : preset.height;
    resolutionLabel.textContent = `${width} × ${height} px`;
    const tvMode = formFactor === 'tv';
    displayNote.textContent = tvMode ? t('Android TV : écran 16:9 simulé; le lanceur Android TV dédié n’est pas encore intégré.') : '';
    displayNote.classList.toggle('hidden', !tvMode);
  }

  function applyDeviceScale() {
    // Keep the device scaled while the emulator page owns the scroll area.
    const previousScrollTop = viewport.scrollTop;
    const previousScrollLeft = viewport.scrollLeft;
    workspace.style.minHeight = `${viewport.clientHeight}px`;
    const railWidth = deviceRail.classList.contains('hidden') ? 0 : deviceRail.getBoundingClientRect().width;
    const logPanelWidth = formFactor === 'tv' ? 0 : buildLogPanel.getBoundingClientRect().width;
    const logcatPanelWidth = logcatPanel.getBoundingClientRect().width;
    const availableWidth = Math.max(0, viewport.clientWidth);
    workspace.style.width = `${availableWidth}px`;
    workspace.style.minWidth = `${availableWidth}px`;
    if (formFactor !== 'tv') buildLogPanel.style.height = `${Math.max(260, viewport.clientHeight - 24)}px`;
    scaleSlot.style.width = '';
    scaleSlot.style.height = '';
    deviceFrame.style.width = '';
    deviceFrame.style.height = '';
    deviceFrame.style.transform = 'none';
    const base = deviceFrame.getBoundingClientRect();
    if (!base.width || !base.height) return;
    const scale = deviceScale / 100;
    const scaledWidth = Math.ceil(base.width * scale);
    const scaledHeight = Math.ceil(base.height * scale);
    scaleSlot.style.width = `${scaledWidth}px`;
    scaleSlot.style.height = `${scaledHeight}px`;
    deviceFrame.style.transform = `scale(${scale})`;
    const heightOverhead = formFactor === 'tv' ? buildLogPanel.getBoundingClientRect().height + 48 : 36;
    const widthOverhead = logPanelWidth + logcatPanelWidth + railWidth + (formFactor === 'tv' ? 44 : 72);
    workspace.style.minHeight = `${Math.max(viewport.clientHeight, scaledHeight + heightOverhead)}px`;
    workspace.style.minWidth = `${Math.max(availableWidth, scaledWidth + widthOverhead)}px`;
    requestAnimationFrame(() => {
      viewport.scrollTop = Math.min(previousScrollTop, viewport.scrollHeight - viewport.clientHeight);
      viewport.scrollLeft = Math.min(previousScrollLeft, viewport.scrollWidth - viewport.clientWidth);
    });
  }

  function renderOperationLogs(job) {
    if (!job?.id) return;
    const isNewOperation = currentOperationLogJobId !== job.id;
    const followTail = isNewOperation || buildLogList.scrollHeight - buildLogList.scrollTop - buildLogList.clientHeight < 36;
    currentOperationLogJobId = job.id;
    latestOperationLogJob = job;
    const lines = Array.isArray(job.logs) ? job.logs.slice(-240) : [];
    if (job.error && !lines.includes(job.error)) lines.push(job.error);
    const operationLabel = job.type === 'install' ? 'Compilation et installation'
      : job.type === 'start' ? 'Démarrage de l’émulateur'
        : job.type === 'clean' ? 'Nettoyage Gradle'
          : job.type === 'sync' ? 'Synchronisation Gradle' : 'Opération Android';
    buildLogOperation.textContent = t(operationLabel);
    const statusLabel = job.status === 'complete' ? 'Terminé' : job.status === 'failed' ? 'Échec' : job.status === 'running' ? 'En cours' : 'En attente';
    buildLogStatus.textContent = t(statusLabel);
    buildLogStatus.className = `shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${job.status === 'failed' ? 'bg-red-50 text-red-700' : job.status === 'complete' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`;
    buildLogLineCount.textContent = new Intl.NumberFormat().format(lines.length);
    if (!lines.length) {
      buildLogList.replaceChildren(buildLogEmpty);
      buildLogEmpty.classList.remove('hidden');
      return;
    }
    const nodes = lines.map((line, index) => {
      const item = document.createElement('div');
      item.className = `emulator-log-entry ${/\b(?:failed|failure|error|échec|erreur)\b/i.test(line) ? 'text-red-300' : /\b(?:success|successful|succès|installed|ready|terminé)\b/i.test(line) ? 'text-emerald-300' : 'text-[#d6dce7]'}`;
      item.textContent = `${String(index + 1).padStart(3, '0')}  ${line}`;
      return item;
    });
    buildLogList.replaceChildren(...nodes);
    if (followTail) buildLogList.scrollTop = buildLogList.scrollHeight;
  }

  function renderLocalOperationLog(type, line, status = 'running') {
    const id = `${type}:${Date.now()}`;
    renderOperationLogs({ id, type, status, logs: [line] });
  }

  function clearOperationLogs() {
    currentOperationLogJobId = '';
    latestOperationLogJob = null;
    buildLogOperation.textContent = t('Compilation et installation');
    buildLogStatus.textContent = t('En attente');
    buildLogStatus.className = 'shrink-0 rounded-full bg-[#f2f4f7] px-2 py-1 text-[9px] font-semibold text-[#697386]';
    buildLogLineCount.textContent = '0';
    buildLogEmpty.textContent = t('Les sorties Gradle et ADB apparaîtront ici pendant la compilation et l’installation.');
    buildLogEmpty.classList.remove('hidden');
    buildLogList.replaceChildren(buildLogEmpty);
  }

  function renderLogcat(data = null) {
    if (data && Array.isArray(data.lines)) {
      latestLogcatLines = data.lines.slice(-200).map((line) => String(line));
      latestLogcatTag = String(data.tag || '');
      logcatStatusKey = 'À jour';
    }
    const followTail = logcatList.scrollHeight - logcatList.scrollTop - logcatList.clientHeight < 36;
    logcatTagLabel.textContent = latestLogcatTag ? `${t('Tag')} : ${latestLogcatTag}` : t('Tous les tags');
    logcatLineCount.textContent = new Intl.NumberFormat().format(latestLogcatLines.length);
    logcatStatus.textContent = t(logcatStatusKey);
    logcatStatus.className = `shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${logcatStatusKey === 'Indisponible' || logcatStatusKey === 'Émulateur arrêté' ? 'bg-zinc-100 text-zinc-600' : logcatStatusKey === 'Copié' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`;
    logcatEmpty.textContent = t(logcatEmptyKey);
    logcatCopyButton.disabled = !latestLogcatLines.length;
    if (!latestLogcatLines.length) {
      logcatList.replaceChildren(logcatEmpty);
      return;
    }
    const entries = latestLogcatLines.map((line) => {
      const item = document.createElement('div');
      item.className = `emulator-logcat-entry ${/\b(?:fatal|error|exception|crash)\b/i.test(line) ? 'text-red-300' : /\b(?:warn|warning)\b/i.test(line) ? 'text-amber-200' : 'text-[#d6dce7]'}`;
      item.textContent = line;
      return item;
    });
    logcatList.replaceChildren(...entries);
    if (followTail) logcatList.scrollTop = logcatList.scrollHeight;
  }

  async function syncDisplayToDevice() {
    if (!projectId || !running || displayApplying || appliedDisplayKey === displayKey()) return;
    const targetProjectId = projectId;
    const targetKey = displayKey(targetProjectId);
    displayApplying = true;
    renderDisplayControls();
    renderControls();
    try {
      await api.androidEmulatorDisplay(targetProjectId, { formFactor, orientation });
      if (projectId !== targetProjectId) return;
      appliedDisplayKey = targetKey;
      await wait(300);
      await captureScreen();
    } catch (error) {
      if (projectId === targetProjectId) showMessage(friendlyError(error) || 'Impossible de changer le format de l’écran Android.', true);
    } finally {
      displayApplying = false;
      renderDisplayControls();
      renderControls();
    }
  }

  function showMessage(text = '', error = false) {
    messageSource = String(text || '');
    messageIsError = Boolean(error);
    message.textContent = messageSource ? t(messageSource) : '';
    message.classList.toggle('hidden', !text);
    message.classList.toggle('text-red-700', error);
    message.classList.toggle('text-zinc-600', !error);
  }

  function friendlyError(error) {
    const text = String(error?.message || error || 'Erreur de l’émulateur Android.');
    if (/timed out|time out|délai.*expir|a expiré/i.test(text)) return 'Une commande Android a dépassé le délai autorisé. Consultez les journaux du serveur.';
    if (/la commande android a échoué/i.test(text)) return 'Une commande Android a échoué. Consultez les journaux du serveur pour le détail.';
    if (/émulateur android.*(?:arrêté|fermé|fermé avant)|emulator.*(?:exited|closed)|hypervisor/i.test(text)) return 'L’émulateur Android s’est arrêté. Consultez les journaux du serveur pour connaître la cause.';
    return text;
  }

  function showProgress(stage = '', progress = 0) {
    progressSource = String(stage || '');
    progressPercent = Math.max(0, Math.min(100, Number(progress) || 0));
    progressWrap.classList.toggle('hidden', !progressSource);
    if (!progressSource) return;
    progressStage.textContent = t(progressSource);
    progressValue.textContent = `${Math.round(progressPercent)}%`;
    progressBar.style.width = `${progressPercent}%`;
  }

  function setBusy(value) {
    busy = Boolean(value);
    renderControls();
  }

  function isBusy() { return busy || remoteBusy || displayApplying || installBusy; }

  function renderControls() {
    const startupInProgress = starting || startRequested;
    const startLabel = running ? 'Prêt' : isBusy()
      ? (latestStatus.activeJob?.type === 'start' || startupInProgress ? 'Démarrage en cours' : 'Opération en cours')
      : 'Démarrer';
    startButtonLabel.textContent = t(startLabel);
    startButton.title = t(running ? 'Téléphone Android prêt.' : startLabel);
    startButton.setAttribute('aria-label', startButton.title);
    startButton.classList.toggle('emulator-action-ready', running);
    startButton.disabled = isBusy() || displayApplying || running || !sdkFound || !canPrepare || licensesRequired && !licenseAccept.checked;
    const anotherOperationBusy = (busy || remoteBusy) && !startupInProgress && !installBusy;
    installButton.disabled = installBusy || displayApplying || anotherOperationBusy || !(running || startupInProgress);
    installButton.title = t(startupInProgress && !running
      ? 'L’installation démarrera dès que le téléphone Android sera prêt.'
      : 'Compiler et installer l’APK');
    cleanButton.disabled = isBusy() || !projectId;
    syncButton.disabled = isBusy() || !projectId;
    rebuildButton.disabled = isBusy() || !running;
    selectButton.disabled = isBusy() || displayApplying || !running;
    refreshButton.disabled = !running || isBusy() || displayApplying;
    logcatRefreshButton.disabled = !running;
    stopButton.disabled = !running || isBusy() || displayApplying;
    root.querySelectorAll('[data-emulator-key]').forEach((button) => { button.disabled = !running || isBusy(); });
    selectButton.setAttribute('aria-pressed', String(selectionMode));
    selectButton.classList.toggle('bg-zinc-900', selectionMode);
    selectButton.classList.toggle('text-white', selectionMode);
    selectButton.classList.toggle('border-zinc-900', selectionMode);
    image.classList.toggle('cursor-crosshair', selectionMode);
    renderDisplayControls();
  }

  function renderStatus(status = {}) {
    latestStatus = status;
    running = Boolean(status.running);
    starting = Boolean(status.starting || status.activeJob?.type === 'start');
    licensesRequired = Boolean(status.licensesRequired);
    canPrepare = status.canPrepare !== false;
    sdkFound = status.sdkFound !== false;
    remoteBusy = Boolean(status.busy);
    const startingNow = starting || busy && !running;
    const badgeText = running ? 'Émulateur prêt'
      : startingNow ? (status.activeJob?.type === 'start' || starting ? 'Démarrage en cours' : 'Opération en cours')
        : 'Émulateur arrêté';
    stateBadge.textContent = t(badgeText);
    const dashboardStatus = $('#nativeDashboardEmulatorStatus', root);
    if (dashboardStatus) dashboardStatus.textContent = t(badgeText);
    stateBadge.className = `rounded-full px-2.5 py-1 text-[11px] font-medium ${running
      ? 'bg-emerald-50 text-emerald-800'
      : startingNow ? 'bg-amber-50 text-amber-800' : 'bg-zinc-100 text-zinc-600'}`;
    licenseRow.classList.toggle('hidden', running || !status.licensesRequired || !canPrepare);
    if (status.activeJob) {
      showProgress(status.activeJob.stage, status.activeJob.progress);
      renderOperationLogs(status.activeJob);
    }
    else if (!status.busy && !busy) showProgress('', 0);
    if (running && !installBusy && messageIsError && messageSource.startsWith('L’émulateur Android s’est arrêté')) showMessage('');
    if (status.error) showMessage(friendlyError(new Error(status.error)), true);
    else if (!message.textContent && status.otherProjectRunning) showMessage('Un autre projet utilise le téléphone virtuel. Démarrer ici réinitialisera le téléphone et basculera vers ce projet.', false);
    else if (!message.textContent && status.otherOperationBusy) showMessage('Un autre projet prépare son téléphone virtuel. Réessayez dans un instant.', false);
    else if (!message.textContent && running) showMessage('Le téléphone Android est prêt. Installez l’APK pour commencer à le tester.', false);
    else if (!message.textContent && !running && !status.licensesRequired && status.emulatorInstalled && status.imageInstalled) showMessage('Les composants sont prêts. Démarrez le téléphone Android.', false);
    else if (!message.textContent && !status.sdkFound) showMessage('Android SDK et Platform Tools sont requis sur ce PC.', true);
    else if (!message.textContent && status.licensesRequired && !running) showMessage('Android 36 nécessite le téléchargement des composants de l’émulateur.', false);
    renderControls();
    placeholder.classList.toggle('hidden', running);
    deviceFrame.classList.toggle('hidden', !running);
    deviceRail.classList.toggle('hidden', !running);
    if (running && enabled && document.body.classList.contains('emulator-window-mode') && !logcatTimer) {
      logcatStatusKey = 'À jour';
      logcatEmptyKey = 'Aucune ligne Logcat pour ce filtre.';
      renderLogcat();
      void refreshLogcat();
      logcatTimer = setInterval(() => { void refreshLogcat(); }, 2500);
    } else if (!running && logcatTimer) {
      clearInterval(logcatTimer);
      logcatTimer = 0;
    }
    if (!running) {
      logcatStatusKey = 'Émulateur arrêté';
      logcatEmptyKey = 'Démarrez l’émulateur pour charger Logcat.';
      renderLogcat();
    }
    applyDeviceScale();
    if (!running) {
      selectionMode = false;
      if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
      currentObjectUrl = '';
      image.removeAttribute('src');
      image.style.display = 'none';
      screenLoading.classList.add('hidden');
    }
  }

  function handleLanguageChange() {
    renderStatus(latestStatus);
    if (messageSource) showMessage(messageSource, messageIsError);
    if (progressSource) showProgress(progressSource, progressPercent);
    if (latestOperationLogJob) renderOperationLogs(latestOperationLogJob);
    renderLogcat();
    renderDisplayControls();
  }

  function handleDisplayPreferenceStorage(event) {
    if (!projectId || event.key !== `shark:android-display:${projectId}`) return;
    restoreDisplayPreferences(projectId);
    appliedDisplayKey = '';
    renderDisplayControls();
    if (running && document.body.classList.contains('emulator-window-mode')) void syncDisplayToDevice();
  }

  async function refreshStatus() {
    if (!enabled || !projectId) return;
    try {
      const status = await api.androidEmulatorStatus(projectId);
      if (statusErrorSource && messageSource === statusErrorSource && !status.error) {
        statusErrorSource = '';
        showMessage('');
      }
      renderStatus(status);
      if (status.running && document.body.classList.contains('emulator-window-mode')) void syncDisplayToDevice();
    } catch (error) {
      statusErrorSource = friendlyError(error) || 'Impossible de vérifier l’émulateur Android.';
      showMessage(statusErrorSource, true);
    }
  }

  async function captureScreen({ priority = false } = {}) {
    if (!enabled || !projectId || !running) return;
    if (screenshotInFlight) {
      if (priority) screenshotQueued = true;
      return;
    }
    screenshotInFlight = true;
    if (!image.complete || !image.naturalWidth) screenLoading.classList.remove('hidden');
    try {
      const response = await api.androidEmulatorScreenshot(projectId);
      const blob = await response.blob();
      if (!blob.size) { screenLoading.classList.add('hidden'); return; }
      const next = URL.createObjectURL(blob);
      const previous = currentObjectUrl;
      currentObjectUrl = next;
      image.onload = () => {
        image.style.display = 'block';
        screenLoading.classList.add('hidden');
        if (previous) URL.revokeObjectURL(previous);
        if (screenErrorSource && messageSource === screenErrorSource) {
          screenErrorSource = '';
          showMessage(running ? 'Le téléphone Android est prêt. Installez l’APK pour commencer à le tester.' : '');
        }
      };
      image.onerror = () => {
        screenLoading.classList.add('hidden');
        if (next === currentObjectUrl) {
          screenErrorSource = 'Impossible d’afficher la capture de l’émulateur.';
          showMessage(screenErrorSource, true);
        }
      };
      image.src = next;
    } catch (error) {
      screenLoading.classList.add('hidden');
      if (running) {
        screenErrorSource = friendlyError(error) || 'L’écran Android est momentanément indisponible.';
        showMessage(screenErrorSource, true);
      }
    } finally {
      screenshotInFlight = false;
      if (screenshotQueued) {
        screenshotQueued = false;
        if (enabled && projectId && running) queueMicrotask(() => { void captureScreen(); });
      }
    }
  }

  async function refreshLogcat() {
    if (!enabled || !running || logcatInFlight) return;
    const targetProjectId = projectId;
    const tag = logcatTagInput.value.trim();
    if (tag && !/^[A-Za-z0-9_.-]{1,80}$/.test(tag)) {
      logcatStatusKey = 'Tag Android invalide';
      logcatEmptyKey = 'Utilisez uniquement des lettres, chiffres, points, tirets ou soulignés.';
      renderLogcat();
      return;
    }
    logcatInFlight = true;
    try {
      const result = await api.androidEmulatorLogcat(targetProjectId, tag);
      if (projectId !== targetProjectId) return;
      logcatEmptyKey = 'Aucune ligne Logcat pour ce filtre.';
      renderLogcat(result);
    } catch {
      if (projectId !== targetProjectId) return;
      logcatStatusKey = 'Indisponible';
      logcatEmptyKey = 'Impossible de charger Logcat.';
      renderLogcat();
    } finally {
      logcatInFlight = false;
    }
  }

  async function copyLogcat() {
    if (!latestLogcatLines.length) return;
    const text = latestLogcatLines.join('\n');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const field = document.createElement('textarea');
        field.value = text;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        try {
          field.select();
          if (!document.execCommand('copy')) throw new Error('copy failed');
        } finally { field.remove(); }
      }
      logcatStatusKey = 'Copié';
      renderLogcat();
      window.setTimeout(() => {
        if (logcatStatusKey === 'Copié') {
          logcatStatusKey = running ? 'À jour' : 'Émulateur arrêté';
          renderLogcat();
        }
      }, 1800);
    } catch {
      logcatStatusKey = 'Copie impossible';
      renderLogcat();
    }
  }

  async function pollJob(jobId, id = projectId) {
    if (!jobId) return;
    for (;;) {
      const response = await api.androidEmulatorJob(id, jobId);
      const job = response.job;
      renderOperationLogs(job);
      showProgress(job?.stage || '', job?.progress || 0);
      if (job?.status === 'failed') throw new Error(job.error || 'L’opération Android a échoué.');
      if (job?.status === 'complete') return job;
      await wait(900);
    }
  }

  async function runProjectAction(action) {
    if (!projectId || isBusy() || action === 'rebuild' && !running) return;
    const targetProjectId = projectId;
    const stages = {
      clean: ['Nettoyage Gradle en cours…', 'Nettoyage des fichiers de compilation Android…'],
      sync: ['Synchronisation Gradle en cours…', 'Synchronisation du projet Gradle Android…'],
      rebuild: ['Reconstruction et installation de l’APK…', 'Compilation de l’APK du projet…'],
    };
    const [messageText, stageText] = stages[action];
    setBusy(true);
    showMessage(messageText);
    showProgress(stageText, 1);
    try {
      const response = await api.androidEmulatorAction(targetProjectId, action);
      let job = response.job;
      renderOperationLogs(job);
      if (job?.status === 'running') job = await pollJob(job.id, targetProjectId);
      showProgress('', 100);
      if (action === 'clean') showMessage('Nettoyage Android terminé.');
      else if (action === 'sync') showMessage('Synchronisation Gradle terminée.');
      else if (job?.result?.launchWarning) showMessage(friendlyError(new Error(job.result.launchWarning)), true);
      else {
        showMessage('APK reconstruit, installé et lancé sur le téléphone Android.');
        await captureScreen();
      }
    } catch (error) {
      if (latestOperationLogJob?.status !== 'failed') renderLocalOperationLog(action, friendlyError(error) || 'L’opération Gradle a échoué.', 'failed');
      showProgress('', 0);
      showMessage(friendlyError(error) || 'L’opération Gradle a échoué.', true);
      onError(error);
    } finally {
      setBusy(false);
      await refreshStatus();
    }
  }

  startButton.addEventListener('click', async () => {
    if (!projectId || isBusy() || running) return;
    startRequested = true;
    setBusy(true);
    showMessage('Préparation du téléphone Android local…');
    showProgress('Vérification des outils Android…', 1);
    try {
      const response = await api.startAndroidEmulator(projectId, licenseAccept.checked);
      const job = response.job;
      if (job?.status === 'running') {
        renderOperationLogs(job);
        const completed = await pollJob(job.id);
        showMessage(completed.result?.running ? 'Le téléphone Android est prêt. Installez l’APK pour commencer à le tester.' : completed.stage);
        showProgress('', 100);
      } else showMessage(job?.stage || 'Le téléphone Android est déjà démarré.');
      await refreshStatus();
    } catch (error) {
      if (latestOperationLogJob?.status !== 'failed') renderLocalOperationLog('start', friendlyError(error) || 'Impossible de démarrer l’émulateur Android.', 'failed');
      showProgress('', 0);
      showMessage(friendlyError(error) || 'Impossible de démarrer l’émulateur Android.', true);
      onError(error);
    } finally {
      startRequested = false;
      setBusy(false);
      await refreshStatus();
    }
  });
  licenseAccept.addEventListener('change', renderControls);
  cleanButton.addEventListener('click', () => { void runProjectAction('clean'); });
  syncButton.addEventListener('click', () => { void runProjectAction('sync'); });
  rebuildButton.addEventListener('click', () => { void runProjectAction('rebuild'); });

  profileButtons.forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.emulatorProfile;
    if (!['phone', 'tablet', 'tv'].includes(next) || next === formFactor) return;
    formFactor = next;
    if (formFactor === 'tv') orientation = 'landscape';
    appliedDisplayKey = '';
    persistDisplayPreferences();
    renderDisplayControls();
    void syncDisplayToDevice();
  }));

  orientationButton.addEventListener('click', () => {
    if (formFactor === 'tv' || displayApplying) return;
    orientation = orientation === 'portrait' ? 'landscape' : 'portrait';
    appliedDisplayKey = '';
    persistDisplayPreferences();
    renderDisplayControls();
    void syncDisplayToDevice();
  });

  scaleInput.addEventListener('input', () => {
    deviceScale = Math.max(70, Math.min(300, Number(scaleInput.value) || 100));
    renderDisplayControls();
    persistDisplayPreferences();
  });

  async function waitForEmulatorReady(targetProjectId) {
    const deadline = Date.now() + 8 * 60 * 1000;
    while (Date.now() < deadline) {
      if (projectId !== targetProjectId) throw new Error('Le projet Android a changé pendant l’attente.');
      const status = await api.androidEmulatorStatus(targetProjectId);
      renderStatus(status);
      if (status.running) return;
      if (status.activeJob?.type === 'start' && status.activeJob.status === 'failed') {
        throw new Error(status.activeJob.error || 'Le démarrage Android a échoué.');
      }
      if (!status.starting && !status.busy) {
        throw new Error(status.error || 'Le téléphone Android est arrêté.');
      }
      showMessage('Attente du démarrage du téléphone Android…');
      showProgress(status.activeJob?.stage || 'Démarrage du téléphone Android…', status.activeJob?.progress || 89);
      await wait(900);
    }
    throw new Error('Le démarrage Android a dépassé le délai autorisé.');
  }

  installButton.addEventListener('click', async () => {
    const targetProjectId = projectId;
    const startupInProgress = starting || startRequested;
    if (!targetProjectId || installBusy || displayApplying || (!running && !startupInProgress)) return;
    installBusy = true;
    setBusy(true);
    try {
      if (!running) {
        showMessage('Attente du démarrage du téléphone Android…');
        await waitForEmulatorReady(targetProjectId);
      }
      if (projectId !== targetProjectId) return;
      showMessage('Compilation de l’APK et installation sur le téléphone…');
      showProgress('Compilation de l’APK du projet…', 1);
      const response = await api.installProjectOnAndroidEmulator(targetProjectId);
      const job = response.job;
      renderOperationLogs(job);
      const completed = job?.status === 'running' ? await pollJob(job.id) : job;
      showProgress('', 100);
      if (completed?.result?.launchWarning) showMessage(friendlyError(new Error(completed.result.launchWarning)), true);
      else showMessage('APK installé et lancé sur le téléphone Android.');
      await captureScreen();
    } catch (error) {
      if (latestOperationLogJob?.status !== 'failed') renderLocalOperationLog('install', friendlyError(error) || 'Impossible d’installer le projet Android.', 'failed');
      showProgress('', 0);
      showMessage(friendlyError(error) || 'Impossible d’installer le projet Android.', true);
      onError(error);
    } finally {
      installBusy = false;
      setBusy(false);
      await refreshStatus();
    }
  });

  stopButton.addEventListener('click', async () => {
    if (!projectId || isBusy()) return;
    setBusy(true);
    try {
      await api.stopAndroidEmulator(projectId);
      running = false;
      showProgress('', 0);
      showMessage('L’émulateur Android est arrêté.');
    } catch (error) { showMessage(friendlyError(error) || 'Impossible d’arrêter l’émulateur.', true); }
    finally { setBusy(false); await refreshStatus(); }
  });

  refreshButton.addEventListener('click', () => { void captureScreen({ priority: true }); });
  logcatRefreshButton.addEventListener('click', () => { void refreshLogcat(); });
  logcatCopyButton.addEventListener('click', () => { void copyLogcat(); });
  logcatTagInput.addEventListener('input', () => {
    clearTimeout(logcatTagTimer);
    logcatTagTimer = window.setTimeout(() => { void refreshLogcat(); }, 300);
  });
  logcatTagInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      clearTimeout(logcatTagTimer);
      void refreshLogcat();
    }
  });

  selectButton.addEventListener('click', () => {
    selectionMode = !selectionMode;
    showMessage(selectionMode ? 'Cliquez sur un composant de l’application pour le transmettre à Shark.' : '');
    renderControls();
  });

  root.querySelectorAll('[data-emulator-key]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!projectId || !running || isBusy()) return;
      try { await api.androidEmulatorInput(projectId, { type: 'key', key: button.dataset.emulatorKey }); await wait(60); await captureScreen({ priority: true }); }
      catch (error) { showMessage(friendlyError(error) || 'La commande Android n’a pas été envoyée.', true); }
    });
  });

  function point(event) {
    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height || !image.naturalWidth || !image.naturalHeight) return null;
    const x = Math.round((event.clientX - rect.left) / rect.width * image.naturalWidth);
    const y = Math.round((event.clientY - rect.top) / rect.height * image.naturalHeight);
    if (x < 0 || y < 0 || x >= image.naturalWidth || y >= image.naturalHeight) return null;
    return { x, y };
  }

  image.addEventListener('pointerdown', (event) => {
    if (!running || isBusy()) return;
    const start = point(event);
    if (!start) return;
    pointerStart = { ...start, clientX: event.clientX, clientY: event.clientY };
    image.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  image.addEventListener('pointerup', async (event) => {
    if (!pointerStart || !projectId) return;
    const end = point(event) || pointerStart;
    const start = pointerStart;
    pointerStart = null;
    event.preventDefault();
    if (selectionMode) {
      try {
        const { element } = await api.selectAndroidEmulatorElement(projectId, end.x, end.y);
        selectionMode = false;
        renderControls();
        showMessage('Élément Android sélectionné. Décrivez maintenant la modification à apporter dans le chat.');
        onElementSelected(element);
      } catch (error) { showMessage(friendlyError(error) || 'Impossible de lire cet élément Android.', true); }
      return;
    }
    try {
      const distance = Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY);
      if (distance > 8) await api.androidEmulatorInput(projectId, { type: 'swipe', x1: start.x, y1: start.y, x2: end.x, y2: end.y });
      else await api.androidEmulatorInput(projectId, { type: 'tap', x: end.x, y: end.y });
      await wait(80);
      await captureScreen({ priority: true });
    } catch (error) { showMessage(friendlyError(error) || 'Le toucher n’a pas été envoyé à Android.', true); }
  });
  image.addEventListener('pointercancel', () => { pointerStart = null; });

  function schedulePolling() {
    clearInterval(statusTimer);
    clearInterval(screenTimer);
    clearInterval(logcatTimer);
    logcatTimer = 0;
    if (!enabled) return;
    statusTimer = setInterval(() => { void refreshStatus(); }, 2500);
    if (document.body.classList.contains('emulator-window-mode')) screenTimer = setInterval(() => { if (running) void captureScreen(); }, 1400);
  }

  function update(project) {
    const nextId = project?.target === 'android-native' ? project.id : '';
    if (projectId === nextId) return;
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = '';
    image.removeAttribute('src');
    image.style.display = 'none';
    screenLoading.classList.add('hidden');
    clearInterval(logcatTimer);
    logcatTimer = 0;
    clearTimeout(logcatTagTimer);
    screenshotQueued = false;
    projectId = nextId || '';
    enabled = Boolean(projectId);
    screenErrorSource = '';
    statusErrorSource = '';
    appliedDisplayKey = '';
    clearOperationLogs();
    latestLogcatLines = [];
    latestLogcatTag = '';
    logcatStatusKey = 'En attente';
    logcatEmptyKey = 'Démarrez l’émulateur pour charger Logcat.';
    if (enabled) restoreDisplayPreferences(projectId);
    logcatTagInput.value = '';
    selectionMode = false;
    renderDisplayControls();
    renderLogcat();
    showProgress('', 0);
    if (enabled) {
      showMessage('');
      schedulePolling();
      void refreshStatus();
      if (document.body.classList.contains('emulator-window-mode')) void captureScreen();
    } else {
      clearInterval(statusTimer);
      clearInterval(screenTimer);
      running = false;
      renderControls();
    }
  }

  function dispose() {
    clearInterval(statusTimer);
    clearInterval(screenTimer);
    clearInterval(logcatTimer);
    clearTimeout(logcatTagTimer);
    resizeObserver?.disconnect();
    window.removeEventListener('resize', applyDeviceScale);
    window.removeEventListener('shark:language-change', handleLanguageChange);
    window.removeEventListener('storage', handleDisplayPreferenceStorage);
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    image.removeAttribute('src');
    image.style.display = 'none';
  }

  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => applyDeviceScale()) : null;
  resizeObserver?.observe(viewport);
  resizeObserver?.observe(deviceFrame);
  window.addEventListener('resize', applyDeviceScale);
  window.addEventListener('shark:language-change', handleLanguageChange);
  window.addEventListener('storage', handleDisplayPreferenceStorage);
  return { update, dispose };
}
