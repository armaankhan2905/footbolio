// Ways for a recruiter to dig in: filter the squad, trace a skill to the
// projects that use it, read a trophy, and sign the transfer offer.
import { animate } from 'motion';
import { squad, skills, profile } from '../data.js';
import { emit, on } from './hub.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

const FILTERS = {
  All: () => true,
  'AI / ML': (p) => ['PhishShield', 'PrivacyLens', 'AgentSwarm', 'AgentGuard', 'AirSync', 'WeatherGuard'].includes(p.name),
  Security: (p) => ['PhishShield', 'PrivacyLens', 'AgentGuard', 'CTRL-ALT-TRUST'].includes(p.name),
  'Full-stack': (p) => ['ClaimSaathi', 'TextTrace', 'WeatherGuard', 'AgentGuard', 'Mission Control'].includes(p.name),
  Live: (p) => Boolean(p.live),
};

// which players use a skill, judged only by each project's own tech list
const ALIASES = {
  HTML: ['HTML'], CSS: ['CSS'], 'Computer Vision': ['Computer Vision'], 'Multi-agent AI': ['Multi-agent AI'],
  'BERT NER': ['BERT NER'], JavaScript: ['JavaScript'], Java: ['Java'], Cybersecurity: ['Zero Trust', 'SCADA'],
};
const usedBy = (skill) => {
  const wanted = ALIASES[skill] ?? [skill];
  return squad.map((p, i) => ({ p, i })).filter(({ p }) => p.tech.some((t) => wanted.includes(t)));
};

export function setupScouting({ openProject, reducedMotion }) {
  // ---------- squad filters ----------
  const bar = $('#filters');
  const roster = [...$('#roster').children];
  bar.append(...Object.keys(FILTERS).map((name, n) => {
    const b = el('button', { type: 'button', textContent: name });
    b.setAttribute('aria-pressed', n === 0);
    b.onclick = () => {
      [...bar.children].forEach((o) => o.setAttribute('aria-pressed', o === b));
      const keep = squad.map(FILTERS[name]);
      roster.forEach((chip, i) => chip.classList.toggle('benched', !keep[i]));
      const left = keep.filter(Boolean).length;
      $('#shown').textContent = left < squad.length ? `${left} of ${squad.length} on the pitch` : '';
      emit('filter', keep);
    };
    return b;
  }));

  // ---------- skill → projects ----------
  const result = $('#skill-result');
  const chips = [...document.querySelectorAll('#skills .tags li')];
  const all = skills.flatMap((s) => s.items);
  chips.forEach((chip, i) => {
    const skill = all[i];
    const hits = usedBy(skill);
    if (!hits.length) return;
    const b = el('button', { type: 'button', textContent: skill });
    b.append(el('b', { textContent: hits.length }));
    b.onclick = () => {
      document.querySelectorAll('#skills button').forEach((o) => o.setAttribute('aria-pressed', o === b));
      const title = el('strong', { textContent: `Projects using ${skill}` });
      result.replaceChildren(title, ...hits.map(({ p, i: index }) => {
        const go = el('button', { type: 'button', textContent: p.name });
        go.style.setProperty('--c', p.color);
        go.onclick = () => openProject(index);
        return go;
      }));
      if (!reducedMotion) animate(result, { opacity: [0, 1], y: [10, 0] }, { duration: 0.25 });
    };
    chip.replaceChildren(b);
    chip.classList.add('linked');
  });

  // ---------- trophies and pillars picked in 3D ----------
  const card = $('#info');
  let timer = 0;
  on('info', ({ kicker, title, text }) => {
    card.querySelector('em').textContent = kicker;
    card.querySelector('strong').textContent = title;
    card.querySelector('span').textContent = text;
    card.hidden = false;
    if (!reducedMotion) animate(card, { opacity: [0, 1], y: [14, 0] }, { duration: 0.25 });
    clearTimeout(timer);
    timer = setTimeout(() => { card.hidden = true; }, 5000);
  });
  on('chapter', () => { card.hidden = true; });
  card.querySelector('button').onclick = () => { card.hidden = true; };
  on('semester', (i) => {
    document.querySelectorAll('#semesters details').forEach((d, k) => { d.open = k === i; });
  });

  // ---------- the contract ----------
  const contract = $('#contract');
  const pad = contract.querySelector('canvas');
  const g = pad.getContext('2d');
  const send = $('#send-offer');
  let drawing = false, length = 0, last = null;
  const at = (e) => {
    const r = pad.getBoundingClientRect();
    return [((e.clientX - r.x) / r.width) * pad.width, ((e.clientY - r.y) / r.height) * pad.height];
  };
  const clear = () => {
    g.clearRect(0, 0, pad.width, pad.height);
    length = 0;
    send.disabled = true;
    pad.parentElement.classList.remove('inked');
    contract.classList.remove('signed');
  };
  pad.addEventListener('pointerdown', (e) => { pad.parentElement.classList.add('inked'); drawing = true; last = at(e); pad.setPointerCapture(e.pointerId); });
  pad.addEventListener('pointerup', () => { drawing = false; });
  pad.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = at(e);
    g.strokeStyle = '#1b2a66'; g.lineWidth = 3.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke();
    length += Math.hypot(p[0] - last[0], p[1] - last[1]);
    last = p;
    if (length > 120) send.disabled = false;
  });
  $('#offer').onclick = () => {
    clear();
    contract.showModal();
    if (!reducedMotion) animate(contract, { opacity: [0, 1], y: [40, 0], rotate: [-2, 0] }, { type: 'spring', bounce: 0.3, duration: 0.55 });
  };
  contract.querySelector('.close').onclick = () => contract.close();
  contract.onclick = (e) => { if (e.target === contract) contract.close(); };
  $('#clear-sign').onclick = clear;
  send.onclick = () => {
    contract.classList.add('signed');
    emit('signed');
    // nothing is sent anywhere: the signature only unlocks the way to say hello
    window.open(profile.linkedin, '_blank', 'noopener');
  };
}
