// A clean one-page summary for printing or saving as PDF.
import { profile, semesters, squad, hackathons, certificates, skills } from '../data.js';

const el = (tag, text = '', ...children) => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.append(...children);
  return node;
};

export function setupProgramme() {
  const sheet = document.querySelector('#print-sheet');
  const list = (items) => el('ul', '', ...items.map((t) => el('li', t)));
  sheet.append(
    el('h1', profile.name),
    el('p', `${profile.role} · ${profile.city}`),
    el('p', `${profile.linkedin}  ·  ${profile.github}  ·  ${profile.leetcode}`),
    el('h2', 'Education'),
    list([
      `Chitkara University, BE CSE (AI/ML): CGPA ${semesters.at(-1).cgpa.toFixed(2)} (SGPA ${semesters.map((s) => s.sgpa.toFixed(2)).join(' → ')})`,
      'Class 12 board examinations: 85%',
      'Class 10 board examinations: 93%, Head Boy',
    ]),
    el('h2', 'Projects'),
    el('ul', '', ...squad.map((p) => el('li', '', el('strong', p.name), `: ${p.tag}. ${p.tech.join(', ')}.`))),
    el('h2', 'Hackathons'),
    el('p', hackathons.map((h) => (h.result ? `${h.name} (${h.result})` : h.name)).join(' · ')),
    el('h2', 'Certifications'),
    el('p', certificates.map((c) => `${c.title} (${c.by}, ${c.date})`).join(' · ')),
    el('h2', 'Skills'),
    list(skills.map((s) => `${s.group}: ${s.items.join(', ')}`)),
    el('p', '100+ LeetCode problems solved. Football above all sports.'),
  );
  document.querySelector('#programme').onclick = () => window.print();
}
