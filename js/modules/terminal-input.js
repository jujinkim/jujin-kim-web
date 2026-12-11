import { room3d } from './room3d.js?v=20261207.1';
import { CONTACT_EMAIL } from '../constants.js?v=20261207.1';
import { toggleSwarm, toggleSound, swarmGeneration, resetSwarm, swarmPulse } from './animations.js?v=20261207.1';
import { navigateToSection, sectionIds, activeSection } from './navigation.js?v=20261207.1';
import { setLamp, roomPulse } from './room-life.js?v=20261207.1';
import { PHASES, currentDaylight, kstClock, kstToday, phaseTime, setSkyTime, sunEvents } from './daylight.js?v=20261207.1';
import { SUPPORTED_LANGS, getLang, getLangLabel, setLang, t } from './i18n.js?v=20261207.1';

let currentInput = '';
let commandHistory = [];
let historyIndex = -1;
let isActive = false;
let isOpen = false;
let panel = null;
let toggleButton = null;
let closeButton = null;
let outputDiv = null;
let inputSpan = null;
let placeholderSpan = null;

const MOBILE_BREAKPOINT = 768;

function shouldDisableTerminalInput() {
    const isSmallViewport = document.getElementById('monitor-glass').clientWidth <= MOBILE_BREAKPOINT;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    return isSmallViewport || isCoarsePointer;
}

function disableMobileTerminalUI() {
    if (toggleButton) {
        toggleButton.style.display = 'none';
        toggleButton.setAttribute('disabled', 'true');
        toggleButton.setAttribute('aria-expanded', 'false');
    }

    if (panel) {
        panel.classList.remove('is-open');
        panel.setAttribute('aria-hidden', 'true');
        panel.style.display = 'none';
    }

    document.body.classList.add('terminal-mobile-disabled');
    isActive = false;
    isOpen = false;
    document.body.classList.remove('terminal-open');
    document.removeEventListener('keydown', handleToggleShortcut);
    document.removeEventListener('keydown', handleTerminalInput);
}

// name -> { help: string | () => string, run(args) -> text | null }. help lists them in this order.
const commands = new Map();

export function registerCommand(name, help, run) {
    commands.set(name, { help, run });
}

// "~/projects", "projects/", "about.md", "tech" -> a section id, or null.
function sectionFor(arg) {
    if (arg === undefined || arg === '~' || arg === '..' || arg === '/') return 'home';
    const name = arg.toLowerCase().replace(/^(~\/|\.\/)/, '').replace(/\/$/, '').replace(/\.md$/, '');
    const alias = { welcome: 'home', tech: 'technologies', career: 'about', skills: 'projects' }[name] ?? name;
    return sectionIds().includes(alias) ? alias : null;
}

function go(command, arg) {
    const target = sectionFor(arg);
    if (!target) return t('cmd.noSuchFile', { command, arg });
    if (target === activeSection()) return t('cmd.alreadyIn', { target });
    navigateToSection(target);
    return null;
}

registerCommand('help', () => t('cmd.help.help'), () => {
    const width = Math.max(...[...commands.keys()].map((name) => name.length));
    const rows = [...commands].map(([name, { help }]) => `  ${name.padEnd(width)}  ${typeof help === 'function' ? help() : help}`);
    return `${t('cmd.helpHeader')}\n${rows.join('\n')}\n\n${t('cmd.helpFooter')}`;
});
registerCommand('ls', () => t('cmd.help.ls'), () => sectionIds().map((id) => `${id}/`).join('  '));
registerCommand('cd', () => t('cmd.help.cd'), (args) => go('cd', args[0]));
registerCommand('cat', () => t('cmd.help.cat'), (args) => go('cat', args[0]));
registerCommand('open', () => t('cmd.help.open'), (args) => go('open', args[0]));
registerCommand('about', () => t('cmd.help.about'), () => go('cd', 'about'));
registerCommand('skills', () => t('cmd.help.skills'), () => go('cd', 'projects'));
registerCommand(
    'contact',
    () => t('cmd.help.contact'),
    () => t('cmd.contact', { email: CONTACT_EMAIL })
);
registerCommand('date', () => t('cmd.help.date'), () => new Date().toString());
registerCommand('lamp', () => t('cmd.help.lamp'), (args) => {
    const on = setLamp(args[0] === 'on' ? true : args[0] === 'off' ? false : undefined);
    return t(on ? 'cmd.lampOn' : 'cmd.lampOff');
});
registerCommand('sky', () => t('cmd.help.sky', { phases: PHASES.join('|') }), (args) => {
    const arg = (args[0] || '').toLowerCase();
    const clock = /^(\d{1,2}):(\d{2})$/.exec(arg);
    if (clock && +clock[1] < 24 && +clock[2] < 60) setSkyTime(kstToday(+clock[1], +clock[2]));
    else if (PHASES.includes(arg)) setSkyTime(phaseTime(arg, Date.now()));
    else if (arg === 'now') setSkyTime(null);
    else if (arg) return t('cmd.skyUsage', { phases: PHASES.join('|') });
    const day = currentDaylight();
    const events = sunEvents(day.ms);
    return t('cmd.skyStatus', {
        time: kstClock(day.ms),
        phase: t(`sky.${day.phase}`),
        held: arg && arg !== 'now' ? t('cmd.skyHeld') : '',
        sunrise: kstClock(events.sunrise),
        sunset: kstClock(events.sunset)
    });
});
registerCommand('perf', () => t('cmd.help.perf'), () => {
    const d = window.crtDiagnostics;
    const frames = (d?.samples || []).slice(-4).map((s) => `${s.fps.toFixed(0)}fps p95 ${s.p95.toFixed(0)}ms${s.slow ? ' slow' : ''}`);
    return t('cmd.perf', {
        roomStatus: room3d.status(),
        mode: d?.mode || 'unknown',
        reason: d?.reason ? ` (${d.reason})` : '',
        width: innerWidth,
        height: innerHeight,
        dpr: devicePixelRatio,
        frames: frames.join(' | ') || t('cmd.perfNoSamples')
    });
});
registerCommand('room', () => t('cmd.help.room'), (args) => {
    if (args[0] === 'on') {
        room3d.retry();
        return t('cmd.roomRestart');
    }
    if (!room3d.ready) return t('cmd.roomOff');
    if (!room3d.look(true)) return t('cmd.roomUnavailable');
    if (args[0]) return room3d.focus(args[0]) ? t('cmd.roomFocus', { target: args[0] }) : t('cmd.roomUnknown', { target: args[0] });
    return t('cmd.roomLook');
});
registerCommand('pulse', () => t('cmd.help.pulse'), () => {
    roomPulse();
    return swarmPulse() ? t('cmd.pulseSent') : t('cmd.swarmOff');
});
registerCommand('lang', () => t('cmd.help.lang'), (args) => {
    const next = (args[0] || '').toLowerCase();
    if (!SUPPORTED_LANGS.includes(next)) {
        return t('cmd.langUsage', { current: `${getLang()} (${getLangLabel()})` });
    }
    setLang(next);
    return t('cmd.langSet', { label: getLangLabel(next) });
});
registerCommand('swarm', () => t('cmd.help.swarm'), () => t(toggleSwarm() ? 'cmd.swarmOn' : 'cmd.swarmDisabled'));
registerCommand('gen', () => t('cmd.help.gen'), () => {
    const gen = swarmGeneration();
    return gen === null ? t('cmd.swarmOff') : t('cmd.gen', { gen });
});
registerCommand('reset', () => t('cmd.help.reset'), () =>
    resetSwarm() ? t('cmd.reset') : t('cmd.swarmOff')
);
registerCommand('sound', () => t('cmd.help.sound'), () => {
    const on = toggleSound();
    return on === null ? t('cmd.swarmOff') : t(on ? 'cmd.soundOn' : 'cmd.soundOff');
});
registerCommand('reboot', () => t('cmd.help.reboot'), () => {
    toggleTerminal(false);
    window.dispatchEvent(new CustomEvent('reboot-requested'));
    return null;
});
registerCommand('clear', () => t('cmd.help.clear'), () => {
    if (outputDiv) outputDiv.innerHTML = '';
    return null;
});

export function initTerminalInput() {
    panel = document.getElementById('terminal-panel');
    toggleButton = document.getElementById('terminal-toggle');
    if (!panel || !toggleButton) return;

    closeButton = panel.querySelector('.terminal-panel-close');
    outputDiv = panel.querySelector('.terminal-output');
    inputSpan = panel.querySelector('.terminal-input');
    placeholderSpan = panel.querySelector('.terminal-placeholder');
    if (!outputDiv || !inputSpan) return;

    if (shouldDisableTerminalInput()) {
        disableMobileTerminalUI();
        return;
    }

    panel.style.display = '';
    toggleButton.removeAttribute('disabled');
    document.body.classList.remove('terminal-mobile-disabled');
    isActive = true;

    toggleButton.addEventListener('click', () => toggleTerminal());
    if (closeButton) {
        closeButton.addEventListener('click', () => toggleTerminal(false));
    }

    document.addEventListener('keydown', handleToggleShortcut);
    document.addEventListener('keydown', handleTerminalInput);
}

export function deactivateTerminalInput() {
    isActive = false;
    document.removeEventListener('keydown', handleToggleShortcut);
    document.removeEventListener('keydown', handleTerminalInput);
}

function handleToggleShortcut(e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA' || activeElement.isContentEditable)) {
        return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    toggleTerminal();
}

function toggleTerminal(forceState) {
    if (!panel || !toggleButton) return;
    isOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
    panel.classList.toggle('is-open', isOpen);
    panel.setAttribute('aria-hidden', (!isOpen).toString());
    toggleButton.setAttribute('aria-expanded', isOpen.toString());
    document.body.classList.toggle('terminal-open', isOpen);
    if (isOpen) {
        outputDiv.scrollTop = outputDiv.scrollHeight;
    }
    updatePlaceholder();
}

function handleTerminalInput(e) {
    if (!isActive || !isOpen || shouldDisableTerminalInput()) return;

    if (e.ctrlKey || e.altKey || e.metaKey) return;

    switch(e.key) {
        case 'Enter':
            e.preventDefault();
            processCommand();
            updatePlaceholder();
            break;

        case 'Backspace':
            e.preventDefault();
            currentInput = currentInput.slice(0, -1);
            inputSpan.textContent = currentInput;
            updatePlaceholder();
            break;

        case 'ArrowUp':
            e.preventDefault();
            if (commandHistory.length > 0 && historyIndex < commandHistory.length - 1) {
                historyIndex++;
                currentInput = commandHistory[commandHistory.length - 1 - historyIndex];
                inputSpan.textContent = currentInput;
                updatePlaceholder();
            }
            break;

        case 'ArrowDown':
            e.preventDefault();
            if (historyIndex > 0) {
                historyIndex--;
                currentInput = commandHistory[commandHistory.length - 1 - historyIndex];
                inputSpan.textContent = currentInput;
                updatePlaceholder();
            } else if (historyIndex === 0) {
                historyIndex = -1;
                currentInput = '';
                inputSpan.textContent = '';
                updatePlaceholder();
            }
            break;

        default:
            // Only accept printable characters
            if (e.key.length === 1) {
                e.preventDefault();
                currentInput += e.key;
                inputSpan.textContent = currentInput;
                updatePlaceholder();
            }
            break;
    }
}

function processCommand() {
    if (!inputSpan || !outputDiv) return;

    if (!currentInput.trim()) {
        currentInput = '';
        inputSpan.textContent = '';
        return;
    }

    // Add to history
    commandHistory.push(currentInput);
    historyIndex = -1;

    // Parse command and arguments
    const parts = currentInput.trim().split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    // Add command to output
    const commandLine = document.createElement('div');
    commandLine.style.color = 'var(--terminal-highlight)';
    commandLine.textContent = `> ${currentInput}`;
    commandLine.style.opacity = '1';  // Ensure immediate visibility
    outputDiv.appendChild(commandLine);

    // Execute command
    let result;
    if (commands.has(cmd)) {
        result = commands.get(cmd).run(args);
        window.dispatchEvent(new CustomEvent('terminal-command', { detail: { name: cmd } }));
    } else {
        result = t('cmd.notFound', { cmd });
    }

    // Add result to output
    if (result) {
        const resultDiv = document.createElement('div');
        resultDiv.style.whiteSpace = 'pre-wrap';
        resultDiv.style.marginBottom = '0';
        resultDiv.style.opacity = '1';  // Ensure immediate visibility
        resultDiv.textContent = result;
        outputDiv.appendChild(resultDiv);
    }

    // Scroll to bottom
    outputDiv.scrollTop = outputDiv.scrollHeight;

    // Clear input
    currentInput = '';
    inputSpan.textContent = '';
    updatePlaceholder();
}

function updatePlaceholder() {
    if (!placeholderSpan) return;
    const shouldShow = isOpen && currentInput.length === 0;
    placeholderSpan.style.display = shouldShow ? 'inline' : 'none';
}
