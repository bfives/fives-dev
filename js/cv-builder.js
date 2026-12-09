/* Fives Dev CV Builder. No API keys here: payments + AI run server-side (see /backend). */
(() => {
'use strict';
const CFG = {
  priceLabel: 'R59',              // once-off, all 8 premium templates. Display only; the real amount is enforced server-side
  paymentsEnabled: false,         // set true once backend/functions is deployed
  formspree: 'https://formspree.io/f/mljneerj',
  draftKey: 'fd_cv_draft_v2',
  firebase: { apiKey:'AIzaSyA-yoXoaXijIQddgHBFua3EcUUd_VNVX3c', authDomain:'fives-dev-blog.firebaseapp.com', projectId:'fives-dev-blog', appId:'1:995493291303:web:6c7cb6b4ac50e55e89b502' }
};
const BASE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : 'js/';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/* ---------- Templates: 5 free + 8 premium, each with its own CSS layout (css/cv-builder.css) ---------- */
const TPL = [
  ['classic','Classic','Old school, traditional',0], ['modern','Modern Professional','Clean & contemporary',0],
  ['minimal','Minimalist','Space & simple type',0], ['skills','Skills First','Skills before experience',0],
  ['exec','Executive','Formal corporate',0], ['proexec','Professional Executive','Serif, gold detail',1],
  ['sidebar','Modern Sidebar','Dark left sidebar',1], ['creative','Creative Portfolio','Bold colour header',1],
  ['elegant','Elegant Professional','Centred, refined',1], ['corp','Corporate Elite','Right panel, timeline',1],
  ['twocol','Contemporary Two-Column','Label column layout',1], ['tech','Technical Specialist','Mono, developer style',1],
  ['pmin','Premium Minimalist','Numbered, airy',1]
].map(([id,name,desc,prem]) => ({id,name,desc,prem:!!prem,side:['sidebar','corp'].includes(id)}));
const tplById = id => TPL.find(t => t.id === id) || TPL[0];

/* ---------- Career paths: suggestions only; the user chooses what to use ---------- */
const CAREERS = {
  it:{n:'IT & Technology',ic:'cpu',
    sum:['Information technology candidate with a foundation in IT support, information systems and networking. Keen to apply troubleshooting and problem-solving skills in a professional IT environment.','Detail-oriented candidate with an interest in software development and data analysis, looking to contribute to a technology team while continuing to learn.'],
    sk:['IT support','Troubleshooting','Networking basics','Information systems','Software development','Data analysis','Microsoft Office','SQL','HTML & CSS','Hardware & software installation'],
    ex:['Provided first-line support by troubleshooting hardware, software and network issues for [number] users.','Built [project name] using [languages/tools] to [what it does].'],
    kw:['support','network','database','software','troubleshoot','sql','python','javascript','helpdesk'],secs:['Projects','Certifications','References']},
  acc:{n:'Accounting & Finance',ic:'calc',
    sum:['Finance candidate with a foundation in bookkeeping, financial administration and reconciliations. Accurate, organised and comfortable working with figures and Microsoft Excel.','Detail-focused accounting graduate seeking to apply knowledge of financial records and reporting in a growing finance team.'],
    sk:['Bookkeeping','Financial administration','Reconciliations','Microsoft Excel','Accounts payable','Accounts receivable','Invoicing','Pastel / Sage','Data accuracy','Month-end reporting'],
    ex:['Captured and reconciled [number] transactions per [week/month] with a focus on accuracy.','Prepared invoices and supported month-end reporting using [software].'],
    kw:['reconcil','excel','ledger','invoice','payable','receivable','vat','payroll','audit'],secs:['Certifications','Additional Information','References']},
  health:{n:'Healthcare',ic:'heart',
    sum:['Compassionate healthcare candidate with a commitment to patient care, hygiene and teamwork. Calm under pressure and eager to support clinical teams.','Caring and dependable candidate with practical healthcare exposure, seeking to contribute to quality patient care.'],
    sk:['Patient care','Infection control','Vital signs monitoring','Medical records','Basic first aid','Communication with patients','Teamwork','Confidentiality','Attention to detail'],
    ex:['Assisted [number] patients per shift with [tasks], following infection-control protocols.','Recorded patient information accurately and maintained confidentiality.'],
    kw:['patient','clinical','nursing','hygiene','records','care','ward','first aid'],secs:['Volunteer Experience','Professional Memberships','Certifications']},
  eng:{n:'Engineering & Technical',ic:'cog',
    sum:['Engineering candidate with a practical understanding of technical drawings, safety procedures and maintenance. Methodical and committed to quality.','Technically minded candidate seeking to apply engineering fundamentals and problem-solving in a technical team.'],
    sk:['Technical drawings','AutoCAD','Maintenance','Health & safety','Problem solving','Electrical fundamentals','Mechanical fundamentals','Quality control','Report writing'],
    ex:['Assisted with [maintenance/installation] of [equipment] while following safety procedures.','Produced [drawings/reports] using [software] for [project].'],
    kw:['cad','maintenance','safety','electrical','mechanical','drawing','quality','plant'],secs:['Projects','Certifications','Professional Memberships']},
  edu:{n:'Education & Training',ic:'book',
    sum:['Education candidate with a passion for learning and supporting learners. Organised, patient and able to communicate clearly with learners and parents.','Dedicated tutoring and classroom support candidate with experience helping others understand concepts.'],
    sk:['Lesson planning','Tutoring','Classroom support','Communication','Patience','Assessment & marking','Learner engagement','Microsoft Office'],
    ex:['Tutored [number] learners in [subject], helping them to [result].','Prepared and presented lessons on [topic].'],
    kw:['learner','curriculum','lesson','tutor','assessment','classroom','teaching'],secs:['Volunteer Experience','Achievements','References']},
  admin:{n:'Admin & Office',ic:'file',
    sum:['Organised administrative candidate with strong computer literacy and attention to detail. Reliable, professional and able to manage multiple tasks.','Efficient office support candidate experienced in documents, filing and communication, seeking to add value to a busy team.'],
    sk:['Data capturing','Filing & record keeping','Microsoft Word','Microsoft Excel','Email & phone etiquette','Scheduling','Time management','Typing','Customer communication'],
    ex:['Captured and filed [number] documents per [day/week] with high accuracy.','Managed diaries, calls and correspondence for [team/manager].'],
    kw:['admin','filing','data entry','schedule','reception','office','excel','correspondence'],secs:['Additional Information','Languages','References']},
  retail:{n:'Retail & Customer Service',ic:'bag',
    sum:['Friendly customer service candidate who enjoys helping people. Reliable, quick to learn and comfortable in a fast-paced environment.','Customer-focused candidate with cash handling and stock experience, aiming to deliver a positive customer experience.'],
    sk:['Customer service','Cash handling','Point-of-sale systems','Stock control','Merchandising','Conflict resolution','Teamwork','Communication'],
    ex:['Served [number] customers per shift, resolving queries politely and quickly.','Counted stock and kept shelves replenished and tidy.'],
    kw:['customer','cashier','stock','till','sales','merchandis','retail','service'],secs:['Languages','Achievements','References']},
  hosp:{n:'Hospitality & Tourism',ic:'cup',
    sum:['Hospitality candidate with a warm, professional manner and a strong service ethic. Works well in teams and under pressure.','Guest-focused candidate with food-service or front-of-house exposure, seeking to contribute to excellent guest experiences.'],
    sk:['Guest service','Food & beverage service','Front desk basics','Reservations','Food safety & hygiene','Teamwork','Multitasking','Languages'],
    ex:['Served guests in a [restaurant/hotel] of [size], maintaining high service standards.','Handled bookings and guest queries using [system].'],
    kw:['guest','hotel','restaurant','reservation','front desk','catering','tourism'],secs:['Languages','Certifications','References']},
  trade:{n:'Construction & Trades',ic:'tool',
    sum:['Practical trades candidate with a safety-first attitude and willingness to learn. Reliable, physically fit and able to follow technical instructions.','Hands-on candidate with experience in [trade] seeking to grow within a skilled team.'],
    sk:['Site safety','Reading plans','Hand & power tools','Measuring & marking','Teamwork','Machine operation','Manual handling','Driver’s licence (if held)'],
    ex:['Assisted with [task] on [project], following site safety rules.','Operated [tools/machines] to complete [work] on time.'],
    kw:['site','safety','tools','plans','install','construct','welding','plumb','electrician'],secs:['Certifications','Additional Information','References']},
  media:{n:'Marketing & Media',ic:'mega',
    sum:['Creative marketing candidate with an interest in social media, content and design. Curious, organised and eager to grow brands online.','Communications candidate with strong writing and digital skills, looking to support campaigns and content.'],
    sk:['Social media','Content writing','Canva','Photo & video editing','Campaign support','Basic analytics','Email marketing','Communication'],
    ex:['Created and scheduled [number] posts per [week] on [platforms].','Supported [campaign] by [what you did].'],
    kw:['social media','content','brand','campaign','seo','analytics','design','marketing'],secs:['Projects','Achievements','References']}
};
const STRUCT = {
  exp:{noun:'Entry',add:'Add experience entry',f:[['job','Job title','e.g. IT Support Technician'],['co','Company','e.g. ABC Trading'],['dates','Dates','10/2021 - Present'],['loc','Location','City, Country']],b:['Responsibilities and achievements','One bullet point per line. Press Enter for a new bullet.']},
  edu:{noun:'Qualification',add:'Add education entry',f:[['job','Qualification','e.g. National Diploma in Information Technology'],['co','Institution','e.g. Vaal University of Technology'],['dates','Dates','2024 - 2026'],['loc','Location','City, Province']],b:['Details (optional)','e.g. Major subjects, results or achievements. One line each.']},
  cert:{noun:'Certificate',add:'Add certification',f:[['job','Certificate or course','e.g. CCNAv7: Introduction to Networks'],['co','Provider','e.g. Cisco Networking Academy'],['dates','Year','e.g. 2024']],b:['What it covered (optional)','One short line, or a few bullets.']},
  ref:{noun:'Referee',add:'Add referee',f:[['job','Full name','e.g. Jane Smith'],['co','Position and organisation','e.g. Manager, ABC Trading'],['dates','Email','name@example.com'],['loc','Phone','e.g. 071 000 0000']],b:null}
};
const newItem = () => ({ id: 'e' + Math.random().toString(36).slice(2, 8), job: '', co: '', dates: '', loc: '', b: '' });
const PRESETS = {Education:'edu',Certifications:'cert',References:'ref',Projects:'list','Additional Information':'text',Achievements:'list','Volunteer Experience':'exp',Languages:'skills','Professional Memberships':'list',Awards:'list'};

/* ---------- State ---------- */
let uid = 0; const nid = () => 's' + (++uid) + Math.random().toString(36).slice(2, 5);
const S = { career:'it', tpl:'classic', premium:false, f:{fullName:'',role:'',email:'',phone:'',location:'',link:''},
  secs:[{id:nid(),t:'Professional Profile',k:'text',v:''},{id:nid(),t:'Skills',k:'skills',v:''},{id:nid(),t:'Work Experience',k:'exp',v:'',items:[newItem()]},{id:nid(),t:'Education',k:'edu',v:'',items:[newItem()]},{id:nid(),t:'Certifications',k:'cert',v:'',items:[newItem()]}] };
const effTpl = () => (tplById(S.tpl).prem && !S.premium) ? 'classic' : S.tpl;

/* ---------- CV rendering (pure: same output for preview, thumbnails and PDF) ---------- */
function structHtml(k, it) {
  const t = x => (x || '').trim(), job = t(it.job), co = t(it.co), dates = t(it.dates), loc = t(it.loc), lines = (it.b || '').split('\n').map(l => l.trim()).filter(Boolean), bl = l => /^[-•*]\s*/.test(l), un = l => l.replace(/^[-•*]\s*/, '');
  if (k === 'ref') { const c = [dates && 'Email: ' + dates, loc && 'Cell: ' + loc].filter(Boolean).join(' | '); return `<div class="exp ref"><p class="ref-n">${job ? `<b>${esc(job)}</b>` : ''}${co ? (job ? ', ' : '') + esc(co) : ''}</p>${c ? `<p class="ref-c">${esc(c)}</p>` : ''}</div>`; }
  const meta = k === 'cert' ? '' : [dates, loc].filter(Boolean).join(' | ');
  let det = '';
  if (k === 'exp') det = lines.length ? `<ul class="bul">${lines.map(x => `<li>${esc(un(x))}</li>`).join('')}</ul>` : '';
  else { let open = false; lines.forEach(l => { if (bl(l)) { if (!open) { det += '<ul class="bul">'; open = true; } det += `<li>${esc(un(l))}</li>`; } else { if (open) { det += '</ul>'; open = false; } det += `<p class="exp-d">${esc(l)}</p>`; } }); if (open) det += '</ul>'; }
  const head = k === 'cert' ? `<div class="exp-row"><div class="exp-t">${esc(job)}</div>${dates ? `<div class="exp-y">${esc(dates)}</div>` : ''}</div>` : (job ? `<div class="exp-t">${esc(job)}</div>` : '');
  return `<div class="exp">${head}${co ? `<div class="exp-c">${esc(co)}</div>` : ''}${meta ? `<div class="exp-m">${esc(meta)}</div>` : ''}${det}</div>`;
}
const secText = s => STRUCT[s.k] ? (s.items || []).map(i => [i.job, i.co, i.loc, i.b].join(' ')).join(' ') : s.v;
function body(sec) {
  if (STRUCT[sec.k]) return (sec.items || []).filter(it => [it.job, it.co, it.dates, it.loc, it.b].some(x => (x || '').trim())).map(it => structHtml(sec.k, it)).join('');
  const lines = sec.v.split('\n').map(l => l.trim()).filter(Boolean);
  if (!lines.length) return '';
  if (sec.k === 'skills' && lines.some(l => /^[^:]{2,45}:\s*\S/.test(l))) return lines.map(l => { const m = l.match(/^([^:]{2,45}):\s*(.*)$/); return m ? `<p><b>${esc(m[1])}:</b> ${esc(m[2])}</p>` : `<p>${esc(l)}</p>`; }).join('');
  if (sec.k === 'skills') return `<ul class="chips">${lines.flatMap(l => l.split(/[,;•]/)).map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  let out = '', open = false;
  lines.forEach((l, i) => {
    const b = /^[-•*]\s*/.test(l);
    if (b) { if (!open) { out += '<ul class="bul">'; open = true; } out += `<li>${esc(l.replace(/^[-•*]\s*/, ''))}</li>`; }
    else { if (open) { out += '</ul>'; open = false; }
      const nb = /^[-•*]/.test(lines[i + 1] || ''); out += `<p class="${nb || / \| /.test(l) ? 'ent' : ''}">${esc(l)}</p>`; }
  });
  return out + (open ? '</ul>' : '');
}
function renderCV(data, id) {
  const t = tplById(id), f = data.f;
  const contact = [f.email, f.phone, f.location, ...(f.link || '').split(/\s*[|\n]\s*/)].filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');
  let secs = data.secs.filter(s => body(s));
  if (id === 'skills') secs = [...secs.filter(s => s.k === 'skills'), ...secs.filter(s => s.k !== 'skills')];
  const html = s => `<section class="sec k-${s.k}"><h2>${esc(s.t) || 'Untitled'}</h2><div class="sec-body">${body(s)}</div></section>`;
  const head = `<div class="cv-head"><h1>${esc(f.fullName) || 'Your Name'}</h1>${f.role ? `<p class="role">${esc(f.role)}</p>` : ''}${t.side ? '' : `<ul class="contact">${contact}</ul>`}</div>`;
  if (t.side) {
    const side = secs.filter(s => s.k === 'skills'), main = secs.filter(s => s.k !== 'skills');
    return `<article class="cv t-${id}"><div class="cv-body"><aside class="cv-side"><section class="sec"><h2>Contact</h2><ul class="contact">${contact}</ul></section>${side.map(html).join('')}</aside><div class="cv-main">${head}${main.map(html).join('')}</div></div></article>`;
  }
  return `<article class="cv t-${id}">${head}<div class="cv-body"><div class="cv-main">${secs.map(html).join('')}</div></div></article>`;
}
const SAMPLE = { f:{fullName:'Thandi Nkosi',role:'Junior Administrator',email:'thandi@email.com',phone:'072 000 0000',location:'Johannesburg',link:''},
  secs:[{t:'Profile',k:'text',v:'Organised candidate with strong computer literacy and attention to detail.'},{t:'Skills',k:'skills',v:'Data capturing, Excel, Filing, Communication'},
  {t:'Experience',k:'exp',items:[{job:'Office Assistant',co:'ABC Trading',dates:'01/2024 - Present',loc:'Johannesburg',b:'Captured and filed documents\nSupported daily admin tasks'}]},{t:'Education',k:'edu',items:[{job:'National Diploma in Information Technology',co:'Vaal University of Technology',dates:'2024 - 2026',loc:'Vanderbijlpark',b:'Major in Information Systems'}]}] };

/* ---------- UI helpers ---------- */
let toastT; function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = 'toast', 3200); }
const raf = fn => { let q; return () => { cancelAnimationFrame(q); q = requestAnimationFrame(fn); }; };

/* ---------- Preview ---------- */
let zoomed = false;
function fit() { const fr = $('#frame'), cv = $('#cv .cv'); if (!cv || !fr.clientWidth) return; const base = Math.min(1, (fr.clientWidth - 12) / 794), s = zoomed ? Math.min(1, base * 1.9) : base; fr.classList.toggle('zoomed', zoomed); $('#cvScale').style.transform = `scale(${s})`; $('#page').style.height = cv.offsetHeight * s + 'px'; $('#page').style.width = 794 * s + 'px'; }
function sizeThumbs() { const t = $('.thumb'); if (t && t.clientWidth) $('#tpls').style.setProperty('--ts', t.clientWidth / 794); }
const drawCV = raf(() => { $('#cv').innerHTML = renderCV(S, effTpl()); fit(); });
function switchTpl(id) { const p = $('#page'); p.classList.add('sw'); setTimeout(() => { S.tpl = id; drawCV(); drawTpls(); p.classList.remove('sw'); autosave(); }, 160); }

/* ---------- Template picker (thumbnails are real renders of the actual template) ---------- */
function buildTpls() {
  $('#tpls').innerHTML = TPL.map(t => `<button type="button" class="tpl" data-id="${t.id}" aria-pressed="false" aria-label="${esc(t.name)} template${t.prem ? ', premium' : ', free'}"><div class="thumb">${renderCV(SAMPLE, t.id)}</div>${t.prem ? `<span class="lk" id="lk-${t.id}">${ic('lock')}</span>` : ''}<b>${esc(t.name)}</b><small>${t.prem ? 'Premium' : 'Free'}</small></button>`).join('');
  $('#tpls').addEventListener('click', e => { const b = e.target.closest('.tpl'); if (!b) return; const t = tplById(b.dataset.id); if (t.prem && !S.premium) return openPremium(t); if (t.id !== S.tpl) switchTpl(t.id); if (matchMedia('(max-width:900px)').matches) setTimeout(() => $('#frame').scrollIntoView({ behavior: 'smooth', block: 'start' }), 220); });
}
function drawTpls() { document.querySelectorAll('.tpl').forEach(b => { b.setAttribute('aria-pressed', b.dataset.id === S.tpl && (!tplById(S.tpl).prem || S.premium)); }); document.querySelectorAll('.lk').forEach(l => l.style.display = S.premium ? 'none' : ''); $('#tplName').textContent = tplById(effTpl()).name; }

/* ---------- Careers + suggestions ---------- */
function buildCareers() {
  $('#careers').innerHTML = Object.entries(CAREERS).map(([k, c]) => `<button type="button" class="career" data-k="${k}" aria-pressed="false">${ic(c.ic)}<b>${c.n}</b></button>`).join('');
  $('#careers').addEventListener('click', e => { const b = e.target.closest('.career'); if (b) { S.career = b.dataset.k; drawCareer(); autosave(); } });
}
function drawCareer() {
  const c = CAREERS[S.career];
  document.querySelectorAll('.career').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.career));
  const have = new Set(S.secs.map(s => s.t.toLowerCase()));
  $('#sugg').innerHTML = `<div class="note">Suggestions for <b>${c.n}</b>. Edit everything, and only use what is true for you. Your details are never changed when you switch career.</div>
  <h3>Profile starting points</h3>${c.sum.map((s, i) => `<div class="opt"><p>${esc(s)}</p><button type="button" class="btn-o btn-sm" data-sum="${i}">Use</button></div>`).join('')}
  <h3>Skills ideas <small style="font-weight:400;color:var(--muted)">(tap only the ones you have)</small></h3><div class="pills">${c.sk.map(s => `<button type="button" class="pill" data-sk="${esc(s)}">+ ${esc(s)}</button>`).join('')}</div>
  <h3 style="margin-top:12px">Example experience wording <small style="font-weight:400;color:var(--muted)">(replace [brackets] with your facts)</small></h3>${c.ex.map((s, i) => `<div class="opt"><p>${esc(s)}</p><button type="button" class="btn-o btn-sm" data-ex="${i}">Add</button></div>`).join('')}
  <h3>Recommended sections</h3><div class="pills">${c.secs.map(s => `<button type="button" class="pill" data-addsec="${esc(s)}" ${have.has(s.toLowerCase()) ? 'disabled style="opacity:.5"' : ''}>+ ${esc(s)}</button>`).join('')}</div>
  <h3 style="margin-top:12px">Keywords employers often use</h3><div class="pills">${c.kw.map(k => `<span class="pill">${esc(k)}</span>`).join('')}</div>`;
}
const secBy = k => S.secs.find(s => s.k === k) || null;
$('#sugg').addEventListener('click', e => {
  const c = CAREERS[S.career], b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sum != null) { const s = S.secs.find(x => x.k === 'text'); if (!s) return toast('Add a text section first', 1); if (s.v.trim() && !confirm('Replace your current profile text with this suggestion?')) return; s.v = c.sum[b.dataset.sum]; syncSec(s); toast('Profile suggestion added. Edit it to make it yours'); }
  else if (b.dataset.sk) { const s = secBy('skills'); if (!s) return toast('Add a skills section first', 1); const have = s.v.split(/[,\n;]/).map(x => x.trim().toLowerCase()); if (!have.includes(b.dataset.sk.toLowerCase())) { s.v = s.v.trim() ? s.v.trim().replace(/,$/, '') + ', ' + b.dataset.sk : b.dataset.sk; syncSec(s); } b.classList.add('on'); }
  else if (b.dataset.ex != null) { const s = S.secs.find(x => x.k === 'exp') || S.secs.find(x => x.k === 'list'); if (!s) return toast('Add a Work Experience section first', 1);
    if (s.k === 'exp') { if (!s.items.length) s.items.push(newItem()); const it = s.items[s.items.length - 1]; it.b = (it.b.trim() ? it.b.trim() + '\n' : '') + c.ex[b.dataset.ex]; drawSecs(); }
    else s.v = (s.v.trim() ? s.v.trim() + '\n' : '') + '- ' + c.ex[b.dataset.ex]; syncSec(s); drawCV(); autosave(); toast('Example added. Replace the [brackets] with your own details'); }
  else if (b.dataset.addsec) { addSec(b.dataset.addsec); drawCareer(); }
});
function syncSec(s) { const ta = $(`[data-body="${s.id}"]`); if (ta) ta.value = s.v; drawCV(); autosave(); }

/* ---------- Sections editor: add / rename / delete / reorder / edit ---------- */
const fld = (l, a, v, ph, extra = '') => `<label class="fld"><span>${l}</span><input type="text" ${a} value="${esc(v)}" placeholder="${ph}" maxlength="80" ${extra}></label>`;
function expHtml(s) {
  const C = STRUCT[s.k], fl = (it, [k, l, ph]) => fld(l, `data-fld="${k}"`, it[k], ph, k === 'job' || k === 'co' ? 'autocapitalize="words"' : ''), rest = C.f.slice(2);
  return `<div class="exps">${s.items.map((it, j) => `<div class="exp-card" data-item="${it.id}"><div class="exp-hd"><b>${C.noun} ${j + 1}</b><span>
   <button type="button" class="ib" data-eact="up" aria-label="Move ${C.noun.toLowerCase()} ${j + 1} up" ${j === 0 ? 'disabled' : ''}>${ic('up')}</button><button type="button" class="ib" data-eact="down" aria-label="Move ${C.noun.toLowerCase()} ${j + 1} down" ${j === s.items.length - 1 ? 'disabled' : ''}>${ic('down')}</button><button type="button" class="ib del" data-eact="del" aria-label="Delete ${C.noun.toLowerCase()} ${j + 1}">${ic('trash')}</button></span></div>
   ${fl(it, C.f[0])}${fl(it, C.f[1])}${rest.length > 1 ? `<div class="row2">${rest.map(f => fl(it, f)).join('')}</div>` : rest.map(f => fl(it, f)).join('')}
   ${C.b ? `<label class="fld"><span>${C.b[0]}</span><textarea data-fld="b" placeholder="${C.b[1]}">${esc(it.b)}</textarea></label><button type="button" class="btn-o btn-sm" data-eact="wa">${ic('wand')} Improve my writing</button><div class="wa-out" data-wa="${it.id}" aria-live="polite"></div>` : ''}</div>`).join('')}
   <button type="button" class="btn-o" data-eact="add">${ic('plus')} ${C.add}</button></div>`;
}
function drawSecs() {
  $('#secs').innerHTML = S.secs.map((s, i) => `<div class="sec-card" data-id="${s.id}">
   <div class="sec-top"><input type="text" value="${esc(s.t)}" data-title="${s.id}" aria-label="Section name" maxlength="60">
   <span class="sec-btns"><button type="button" class="ib" data-act="up" aria-label="Move ${esc(s.t)} up" ${i === 0 ? 'disabled' : ''}>${ic('up')}</button>
   <button type="button" class="ib" data-act="down" aria-label="Move ${esc(s.t)} down" ${i === S.secs.length - 1 ? 'disabled' : ''}>${ic('down')}</button>
   <button type="button" class="ib del" data-act="del" aria-label="Delete ${esc(s.t)}">${ic('trash')}</button></span></div>
   ${STRUCT[s.k] ? expHtml(s) : `<textarea data-body="${s.id}" aria-label="${esc(s.t)} content" placeholder="${s.k === 'skills' ? 'Separate with commas, e.g. Excel, Filing, Communication. To group them, start a line with a label, e.g. “Computer skills: Excel, SQL”.' : s.k === 'list' ? 'One line per item. Start bullet lines with “-”. A title line followed by bullets, or containing “ | ”, is shown in bold.' : 'Write a short paragraph.'}">${esc(s.v)}</textarea>
   ${s.k === 'skills' ? '' : `<div style="margin-top:6px"><button type="button" class="btn-o btn-sm" data-act="wa">${ic('wand')} Improve my writing</button></div><div class="wa-out" data-wa="${s.id}" aria-live="polite"></div>`}`}</div>`).join('') || '<p class="hint">No sections yet. Add one below.</p>';
}
function addSec(name, kind) { name = name.trim(); if (!name) return; const pk = Object.keys(PRESETS).find(x => x.toLowerCase() === name.toLowerCase() || x.toLowerCase() === name.toLowerCase() + 's'), k = kind || (pk && PRESETS[pk]) || 'list'; S.secs.push({ id: nid(), t: name, k, v: '', items: STRUCT[k] ? [newItem()] : undefined }); drawSecs(); drawCV(); autosave(); toast(`“${name}” section added`); }
$('#secs').addEventListener('input', e => {
  const t = e.target, card = t.closest('.sec-card'); if (!card) return; const s = S.secs.find(x => x.id === card.dataset.id); if (!s) return;
  if (t.dataset.fld) { const it = s.items.find(x => x.id === t.closest('.exp-card').dataset.item); if (it) it[t.dataset.fld] = t.value; }
  else if (t.dataset.title) s.t = t.value; else s.v = t.value; drawCV(); autosave();
});
$('#secs').addEventListener('click', e => {
  const eb = e.target.closest('[data-eact]');
  if (eb) { const s = S.secs.find(x => x.id === eb.closest('.sec-card').dataset.id), a = eb.dataset.eact; if (!s) return;
    if (a === 'add') { const n = newItem(); s.items.push(n); drawSecs(); drawCV(); autosave(); const f = $(`[data-item="${n.id}"] [data-fld="job"]`); f && f.focus(); return; }
    const card = eb.closest('.exp-card'), id = card.dataset.item, j = s.items.findIndex(x => x.id === id), it = s.items[j];
    if (a === 'wa') return improve(it, 'b', $(`[data-wa="${id}"]`), card.querySelector('[data-fld="b"]'));
    if (a === 'del') { if ([it.job, it.co, it.b].some(x => x.trim()) && !confirm('Delete this experience entry?')) return; s.items.splice(j, 1); }
    else { const k = j + (a === 'up' ? -1 : 1); if (k < 0 || k >= s.items.length) return; [s.items[j], s.items[k]] = [s.items[k], s.items[j]]; }
    drawSecs(); drawCV(); autosave(); const nb = $(`[data-item="${id}"] [data-eact="${a}"]`); nb && !nb.disabled && nb.focus(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return; const id = b.closest('.sec-card').dataset.id, i = S.secs.findIndex(s => s.id === id), s = S.secs[i];
  if (b.dataset.act === 'wa') return improve(s, 'v', $(`[data-wa="${s.id}"]`), $(`[data-body="${s.id}"]`));
  if (b.dataset.act === 'del') { if (secText(s).trim() && !confirm(`Delete “${s.t}” and its content?`)) return; S.secs.splice(i, 1); }
  else { const j = i + (b.dataset.act === 'up' ? -1 : 1); if (j < 0 || j >= S.secs.length) return; [S.secs[i], S.secs[j]] = [S.secs[j], S.secs[i]]; }
  drawSecs(); drawCV(); drawCareer(); autosave();
  const nb = $(`.sec-card[data-id="${id}"] [data-act="${b.dataset.act}"]`); if (nb && !nb.disabled) nb.focus();
});
$('#addSel').innerHTML = '<option value="">Choose a section…</option>' + Object.keys(PRESETS).map(p => `<option>${p}</option>`).join('') + '<option value="__c">Custom section…</option>';
$('#addBtn').addEventListener('click', () => { let v = $('#addSel').value; if (!v) return toast('Choose a section to add', 1); if (v === '__c') { v = $('#addCustom').value; if (!v.trim()) { $('#addCustom').focus(); return toast('Type a name for your section', 1); } } addSec(v, null); $('#addCustom').value = ''; $('#addSel').value = ''; $('#addCustom').hidden = true; });
$('#addSel').addEventListener('change', e => { $('#addCustom').hidden = e.target.value !== '__c'; if (!$('#addCustom').hidden) $('#addCustom').focus(); });

/* ---------- Writing assistant: on-device rules (meaning-preserving, never invents content) ---------- */
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const RULES = [
  [/\bI am an? (hard[- ]?working|[a-z]+) person\b/gi, (m, a) => cap(a.replace(/hard[- ]?working/i, 'hardworking')) + ' individual', 'More professional than “I am a … person”'],
  [/\bhard[- ]working\b/gi, () => 'hardworking', 'Standard spelling'],
  [/\bI (?:can )?work with people\b/gi, () => 'I work well with others', 'Clearer teamwork wording'],
  [/\bI know computers?\b/gi, () => 'I am computer literate', 'More professional phrasing'],
  [/\bgood at\b/gi, () => 'skilled at', 'Stronger wording'], [/\ba lot of\b/gi, () => 'many', 'More formal'],
  [/\bI am looking for\b/gi, () => 'I am seeking', 'More professional'], [/\bi\b/g, () => 'I', 'Capital “I”'],
  [/\b(\w+)\s+\1\b/gi, (m, a) => a, 'Repeated word'], [/ {2,}/g, () => ' ', 'Extra spaces'], [/,(?=[A-Za-z])/g, () => ', ', 'Space after comma'],
  [/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase(), 'Start sentences with a capital letter']
];
const FLAGS = [[/\bteam player\b/gi, '“Team player” is very common. Show teamwork with a real example instead.'], [/\bvery \w+/gi, 'Try a stronger single word instead of “very …”.'], [/\bresponsible for\b/gi, 'Start with an action verb (e.g. “Managed”, “Prepared”) if it is accurate.']];
const STOPW = new Set('the and for with that this have from your you are was were will can not but all any our out has had they them their about into than then over also been being who what when where which while'.split(' '));
function check(text) {
  const out = [];
  RULES.forEach(([re, fn, why]) => { re.lastIndex = 0; let m; const seen = new Set(); while ((m = re.exec(text))) { const rep = m[0].replace(new RegExp(re.source, re.flags.replace('g', '')), fn); if (rep !== m[0] && !seen.has(m[0])) { seen.add(m[0]); out.push({ m: m[0], rep, why }); } if (!re.global) break; } });
  FLAGS.forEach(([re, why]) => { const m = text.match(re); if (m) out.push({ m: m[0], rep: null, why }); });
  const w = (text.toLowerCase().match(/[a-z']{4,}/g) || []).filter(x => !STOPW.has(x)), n = {}; w.forEach(x => n[x] = (n[x] || 0) + 1);
  Object.entries(n).filter(([, c]) => c >= 3).slice(0, 3).forEach(([x, c]) => out.push({ m: x, rep: null, why: `“${x}” appears ${c} times. Try varying your wording.` }));
  const sents = text.split(/(?<=[.!?])\s+/);
  if (sents.filter(s => /^I\b/.test(s.trim())).length >= 3) out.push({ m: '', rep: null, why: 'Several sentences start with “I”. Try starting with skills or actions.' });
  sents.forEach(s => { if (s.split(/\s+/).length > 35) out.push({ m: s.slice(0, 40) + '…', rep: null, why: 'This sentence is long. Split it into two shorter ones.' }); else if ((s.match(/\band\b/gi) || []).length >= 3) out.push({ m: s.slice(0, 40) + '…', rep: null, why: 'This sentence strings many ideas with “and”. Splitting it into separate sentences reads more professionally.' }); });
  return out;
}
function improve(obj, key, box, ta) {
  const text = obj[key] || ''; if (!text.trim()) { box.innerHTML = '<div class="wa">Write something first, then I can suggest improvements.</div>'; return; }
  const items = check(text);
  if (!items.length) { box.innerHTML = '<div class="wa">No issues found. Your wording looks clear.</div>'; return; }
  box.innerHTML = `<div class="wa" role="region" aria-label="Writing suggestions"><b>${items.length} suggestion${items.length > 1 ? 's' : ''}</b> <span class="hint">You decide: edit, accept or dismiss.</span>${items.map((x, i) => `<div class="it" data-i="${i}"><div style="flex:1;min-width:180px">${x.m ? `<mark>${esc(x.m)}</mark> ` : ''}<span class="hint">${esc(x.why)}</span>${x.rep != null ? `<input type="text" value="${esc(x.rep)}" aria-label="Edit suggestion">` : ''}</div><div class="it-b">${x.rep != null ? '<button type="button" class="btn-g btn-sm" data-a="ok">Accept</button> ' : ''}<button type="button" class="btn-o btn-sm" data-a="no">Dismiss</button></div></div>`).join('')}</div>`;
  box.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const row = b.closest('.it'), x = items[row.dataset.i];
    if (b.dataset.a === 'ok') { obj[key] = obj[key].replace(x.m, row.querySelector('input').value); if (ta) ta.value = obj[key]; drawCV(); autosave(); }
    row.remove(); if (!box.querySelector('.it')) box.innerHTML = ''; };
}

/* ---------- Job fit checker: text overlap only, not an ATS score ---------- */
const JSTOP = new Set('provide provides providing provided ensure ensures line assist assists advantage essential looking include includes daily duties handle using use make makes help helps the and for with that this have from your you are was were will can not but all any our out has had they them their about into than then over also been being who what when where which while able must should would could including such per etc job role candidate position looking required requirements responsibilities experience work working team company apply application opportunity ability skills strong good excellent knowledge years year least well new within across each other more most'.split(' '));
const SYN = { ms: 'microsoft', msexcel: 'excel', js: 'javascript', ai: 'artificial', ui: 'interface', ux: 'experience', crm: 'crm', qa: 'quality', hr: 'human' };
const stem = w => { w = (SYN[w] || w).replace(/[^a-z0-9+#]/g, ''); return w.length > 7 ? w.slice(0, 7) : w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w; };
const toks = t => (t.toLowerCase().match(/[a-z0-9+#]+/g) || []);
const sleep = ms => new Promise(r => setTimeout(r, ms)), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function fitData(jt) {
  const cvText = [S.f.role, ...S.secs.map(secText)].join(' '), cvStems = new Set(toks(cvText).map(stem)), cvJoined = toks(cvText).map(stem).join(' ');
  const jw = toks(jt).filter(w => w.length > 2 && !JSTOP.has(w)), cnt = {}; jw.forEach(w => { const k = stem(w); cnt[k] = cnt[k] || { c: 0, w }; cnt[k].c++; });
  const all = toks(jt), bi = {}; for (let i = 0; i < all.length - 1; i++) if (![all[i], all[i + 1]].some(w => JSTOP.has(w) || w.length < 3)) { const k = stem(all[i]) + ' ' + stem(all[i + 1]); bi[k] = bi[k] || { c: 0, w: all[i] + ' ' + all[i + 1] }; bi[k].c++; }
  const carKw = CAREERS[S.career].kw;
  let kws = Object.entries(cnt).sort((a, b) => b[1].c - a[1].c).slice(0, 22).map(([k, v]) => ({ k, w: v.w, one: 1 }));
  Object.entries(bi).filter(([, v]) => v.c >= 2).slice(0, 5).forEach(([k, v]) => kws.push({ k, w: v.w }));
  kws = kws.filter(x => x.k.length > 2).filter((x, i, a) => a.findIndex(y => y.w === x.w) === i);
  const found = kws.filter(x => x.one ? cvStems.has(x.k) : cvJoined.includes(x.k)), miss = kws.filter(x => !found.includes(x));
  const pct = kws.length ? Math.round(found.length / kws.length * 100) : 0;
  const lvl = pct >= 60 ? ['hi', 'Strong overlap', 'Your CV already uses many of the same words as this advert.'] : pct >= 35 ? ['mid', 'Partial overlap', 'Some key words match. Review the missing ones below and add any that honestly apply to you.'] : ['lo', 'Low overlap', 'Your CV uses few of the advert’s words. This may be fine if your experience is relevant but described differently. Check the missing words.'];
  const hits = s => { const t = secText(s); if (!t.trim()) return null; const st = new Set(toks(t).map(stem)), jn = toks(t).map(stem).join(' '); return { t: s.t || 'Untitled', n: found.filter(x => x.one ? st.has(x.k) : jn.includes(x.k)).length }; };
  const perSec = S.secs.map(hits).filter(Boolean), inSkills = miss.filter(x => carKw.some(c => x.w.includes(c.slice(0, 5))));
  return { kws, found, miss, pct, lvl, perSec, inSkills, noRole: !S.f.role.trim() };
}
function fitHtml(d) {
  const chip = (x, i, cls, ico) => `<span class="pill ${cls}" style="--i:${i}"><svg class="i" aria-hidden="true"><use href="#i-${ico}"/></svg>${esc(x.w)}</span>`;
  const zero = d.perSec.filter(s => s.n === 0), top = Math.max(1, ...d.perSec.map(s => s.n));
  const tips = ['Only add missing words that truly describe your skills or experience. Put them in <b>Skills</b> or in the matching experience line.'];
  if (d.inSkills.length) tips.push(`Related to your career path: <b>${d.inSkills.slice(0, 4).map(x => esc(x.w)).join(', ')}</b>. Add them under Skills if they are true for you.`);
  if (zero.length) tips.push(`No matching terms yet in: <b>${zero.map(s => esc(s.t)).join(', ')}</b>.`);
  if (d.noRole) tips.push('Add the job title you are applying for near the top. Employers and scanners look for it.');
  if (d.pct >= 60) tips.push('Good overlap. Next, make sure each keyword is backed by a real example in your experience.');
  return `<div class="fit-res lvl-${d.lvl[0]}">
   <div class="fit-hero"><svg class="gauge" viewBox="0 0 120 120" role="img" aria-label="${d.pct} percent keyword overlap"><circle class="g-bg" cx="60" cy="60" r="52"/><circle class="g-fg" cx="60" cy="60" r="52"/><text class="g-num" x="60" y="68" text-anchor="middle">0%</text></svg>
    <div class="fit-sum"><span class="fit-badge">${d.lvl[1]}</span><p>${d.lvl[2]}</p><small>${d.found.length} of ${d.kws.length} key terms found in your CV</small></div></div>
   <div class="fit-sec"><h3>Found in your CV <em>${d.found.length}</em></h3><div class="pills">${d.found.map((x, i) => chip(x, i, 'found', 'check')).join('') || '<span class="hint">None yet</span>'}</div></div>
   <div class="fit-sec"><h3>Missing from your CV <em>${d.miss.length}</em></h3><div class="pills">${d.miss.map((x, i) => chip(x, i, 'miss', 'plus')).join('') || '<span class="hint">Nothing major missing</span>'}</div></div>
   ${d.perSec.length ? `<div class="fit-sec"><h3>Matches by section</h3>${d.perSec.map((s, i) => `<div class="cov" style="--i:${i}"><span>${esc(s.t)}</span><div class="bar"><i data-w="${Math.round(s.n / top * 100)}"></i></div><b>${s.n}</b></div>`).join('')}</div>` : ''}
   <div class="fit-sec"><h3>Where to improve</h3><ul class="tips">${tips.map((t, i) => `<li style="--i:${i}"><svg class="i" aria-hidden="true"><use href="#i-bulb"/></svg><span>${t}</span></li>`).join('')}</ul></div>
   <p class="disc"><b>What this means:</b> this tool compares the words in the advert with the words in your CV, including common variations (e.g. “communicate” / “communication”). It is guidance only. It is <b>not</b> an ATS score and does not predict whether you will be shortlisted or hired.</p></div>`;
}
function animateFit(out, pct) {
  const fg = out.querySelector('.g-fg'), num = out.querySelector('.g-num'), C = 2 * Math.PI * 52; fg.style.strokeDasharray = C; fg.style.strokeDashoffset = C;
  const done = () => { fg.style.strokeDashoffset = C * (1 - pct / 100); num.textContent = pct + '%'; out.querySelectorAll('.bar i').forEach(b => b.style.width = b.dataset.w + '%'); };
  if (calm()) return done();
  requestAnimationFrame(() => requestAnimationFrame(() => { fg.style.strokeDashoffset = C * (1 - pct / 100); out.querySelectorAll('.bar i').forEach(b => b.style.width = b.dataset.w + '%'); }));
  const t0 = performance.now(), dur = 1100, tick = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); num.textContent = Math.round(pct * e) + '%'; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
let fitBusy = false;
async function jobFit() {
  if (fitBusy) return; const out = $('#fitOut'), btn = $('#fitBtn'), jt = $('#jobText').value, lab = btn.querySelector('span');
  if (jt.trim().length < 40) { out.innerHTML = '<p class="err" role="alert">Paste a longer job description (at least a few lines) to compare.</p>'; $('#jobText').focus(); return; }
  if (toks([S.f.role, ...S.secs.map(secText)].join(' ')).length < 12) {
    out.innerHTML = `<div class="fit-empty"><svg class="i" aria-hidden="true"><use href="#i-edit"/></svg><p><b>Your CV is still almost empty.</b> Add your profile, skills and experience first, then check your match.</p><button type="button" class="btn-o btn-sm" id="fitBack">Go to my CV</button></div>`;
    $('#fitBack').addEventListener('click', () => { if (matchMedia('(max-width:900px)').matches) setPane('edit', true); else window.scrollTo({ top: $('#builder').offsetTop - 8, behavior: 'smooth' }); }); return; }
  fitBusy = true; btn.disabled = true; btn.classList.add('busy'); lab.textContent = 'Checking…';
  const steps = ['Reading the job advert', 'Comparing it with your CV', 'Preparing your results'], d = calm() ? 0 : 420;
  out.innerHTML = `<div class="fit-scan" role="status"><div class="scan-bar"><i></i></div><ul>${steps.map((s, i) => `<li data-i="${i}"><span class="dotl"></span>${s}</li>`).join('')}</ul></div>`;
  const li = [...out.querySelectorAll('.fit-scan li')], bar = out.querySelector('.scan-bar i');
  for (let i = 0; i < li.length; i++) { li[i].classList.add('on'); bar.style.width = ((i + 1) / li.length * 100) + '%'; await sleep(d); li[i].classList.add('ok'); }
  const data = fitData(jt); out.innerHTML = fitHtml(data); animateFit(out, data.pct);
  btn.disabled = false; btn.classList.remove('busy'); lab.textContent = 'Check again'; fitBusy = false;
  out.querySelector('.fit-res').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
}

/* ---------- Draft save / restore (localStorage; cloud sync needs the backend) ---------- */
let saveT; const setStatus = (m, ok) => { $('#status').innerHTML = (ok ? ic('check') : '') + esc(m); };
function save(manual) {
  try { localStorage.setItem(CFG.draftKey, JSON.stringify({ v: 2, at: Date.now(), career: S.career, tpl: S.tpl, f: S.f, secs: S.secs })); setStatus('Draft saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), 1); if (manual) toast('Draft saved on this device'); }
  catch (e) { const full = e && (e.name === 'QuotaExceededError' || e.code === 22); setStatus('Could not save'); toast(full ? 'Browser storage is full. Free some space or download your CV.' : 'Saving is blocked in this browser (private mode?). Download your CV as a PDF instead.', 1); }
}
const autosave = () => { setStatus('Saving…'); clearTimeout(saveT); saveT = setTimeout(() => save(false), 700); };
function restore() {
  try { const raw = localStorage.getItem(CFG.draftKey); if (!raw) return false; const d = JSON.parse(raw); if (!d || d.v !== 2 || !Array.isArray(d.secs)) return false;
    S.career = CAREERS[d.career] ? d.career : 'it'; S.tpl = tplById(d.tpl).id; Object.keys(S.f).forEach(k => S.f[k] = String(d.f?.[k] ?? ''));
    S.secs = d.secs.map(s => ({ id: nid(), t: String(s.t || ''), k: ['text', 'list', 'skills', ...Object.keys(STRUCT)].includes(s.k) ? s.k : 'list', v: String(s.v || ''), items: STRUCT[s.k] ? (Array.isArray(s.items) ? s.items : []).map(i => ({ ...newItem(), job: String(i.job || ''), co: String(i.co || ''), dates: String(i.dates || ''), loc: String(i.loc || ''), b: String(i.b || '') })) : undefined }));
    setStatus('Draft restored (saved ' + new Date(d.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ')', 1); return true; }
  catch { setStatus('Saved draft could not be read'); return false; }
}

/* ---------- PDF: text-based print (selectable text = ATS-friendly), margins 0 so browsers drop URL/date headers ---------- */
/* Own pagination: measure the CV, choose clean break points (between lines/entries, never right after a heading) and print each A4 page as its own block with the Fives Dev mark in the corner. */
const MM = 96 / 25.4, TOPC = 10 * MM;  /* page 1 starts at the very top (each template has its own top padding); later pages get a 10mm top margin */
/* Freeze the line breaks the browser chose while measuring, so the printed page cannot re-wrap and shift text across a page boundary. */
function freezeLines(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n => {
    const txt = n.nodeValue; if (!/\S/.test(txt)) return;
    const rg = document.createRange(), breaks = []; let off = 0, last = null;
    txt.split(/(\s+)/).forEach(part => {
      if (part && !/^\s+$/.test(part)) { rg.setStart(n, off); rg.setEnd(n, off + part.length); const r = rg.getClientRects()[0];
        if (r) { if (last && r.top > last.top + (last.bottom - last.top) * 0.6) breaks.push(off); last = r; } }
      off += part.length;
    });
    for (let i = breaks.length - 1; i >= 0; i--) { const tail = n.splitText(breaks[i]); tail.parentNode.insertBefore(document.createElement('br'), tail); }
  });
  root.classList.add('frozen');
}
function paginate(t, retain) {
  const box = document.createElement('div'); box.className = 'pp pmeasure'; box.innerHTML = renderCV(S, t); document.body.appendChild(box);
  freezeLines(box); const cv = box.firstElementChild, y0 = cv.getBoundingClientRect().top, total = Math.ceil(cv.getBoundingClientRect().height), rel = v => Math.round((v - y0) * 10) / 10;
  const top1 = 0, U = (297 - 10 - 14) * MM, U1 = (297 - 14) * MM, cand = new Set();
  cv.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (r.height > 1) cand.add(rel(r.bottom)); });
  cv.querySelectorAll('p, ul.bul li').forEach(el => { const rg = document.createRange(); rg.selectNodeContents(el); [...rg.getClientRects()].forEach(q => { if (q.height > 2) cand.add(rel(q.bottom)); }); });
  const list = [...cand].filter(x => x > 20 && x < total).sort((x, y) => x - y);
  const span = sel => [...cv.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); return [rel(r.top), rel(r.bottom)]; });
  const keep = span('.exp').filter(([p, q]) => q - p <= U), heads = span('h2');
  const fix = (c, start) => { for (let i = 0; i < 4; i++) { const e = keep.find(([p, q]) => c > p + 1 && c < q - 1); if (e && e[0] > start + 30) c = e[0]; const h = heads.find(([p, q]) => c > p + 1 && c <= q + 12); if (h && h[0] > start + 30) c = h[0]; } return c; };
  const pages = []; let start = 0;
  while (pages.length < 12) {
    const lim = start + (pages.length ? U : U1);
    if (total <= lim + 1) { pages.push([start, total]); break; }
    let c = [...list].reverse().find(x => x > start + 40 && x <= lim); c = c == null ? lim : fix(c, start);
    pages.push([start, c]); start = c;
  }
  const html = box.innerHTML; if (!retain) box.remove(); return { pages, html, top1, box };
}
/* Phones: the browser print system adds its own headers/footers, shrinks the page and can split one CV into several pages, so phones get a real PDF file instead. */
const isPhone = () => matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); });
let pdfUrl = null, pdfT;
async function downloadPDF() {
  const t = effTpl(), name = (S.f.fullName || 'CV').trim().replace(/[^\w\s-]/g, '') || 'CV', b1 = $('#pdfBtn'), b2 = $('#navPdf'), l1 = b1.innerHTML, l2 = b2.innerHTML;
  [b1, b2].forEach(b => b.disabled = true); b1.innerHTML = '<span class="spin"></span> Preparing PDF…'; b2.innerHTML = '<span class="spin"></span> Preparing…';
  try {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch {}
    if (!window.CVPdf) await loadScript(BASE + 'cv-pdf.js');
    const { pages, box } = paginate(t, true); let bytes;
    try { bytes = await CVPdf.build({ cv: box.firstElementChild, pages, tpl: t, title: name + ' - CV', topc: TOPC, base: BASE + 'pdf-fonts/' }); } finally { box.remove(); }
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    pdfUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const a = document.createElement('a'); a.href = pdfUrl; a.download = name.replace(/\s+/g, '_') + '_CV.pdf'; document.body.appendChild(a); a.click(); a.remove();
    $('#pdfOpen').href = pdfUrl; $('#pdfReady').hidden = false; clearTimeout(pdfT); pdfT = setTimeout(() => $('#pdfReady').hidden = true, 45000);
  } finally { b1.disabled = b2.disabled = false; b1.innerHTML = l1; b2.innerHTML = l2; }
}
async function exportPDF() {
  if (isPhone()) { try { await downloadPDF(); return; } catch (e) { console.error(e); toast('Could not create the file here. Opening the print dialog instead.', 1); } }
  return printPDF();
}
async function printPDF() {
  const name = (S.f.fullName || 'CV').trim().replace(/[^\w\s-]/g, '') || 'CV', old = document.title, t = effTpl(), btn = $('#pdfBtn');
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch {}
  const { pages, html, top1 } = paginate(t), m = $('#printMount');
  m.innerHTML = pages.map(([a, b], i) => `<div class="ppage pm-${t}${i === pages.length - 1 ? ' last' : ''}"><div class="pwin pp frozen" style="top:${i ? TOPC : top1}px;height:${b - a}px"><div style="margin-top:-${a}px">${html}</div></div><a class="pbrand" href="https://fivesdev.co.za/"><span class="fd-logo">&lt;5&gt;</span><span>Powered by <b>Fives Dev</b></span></a></div>`).join('');
  document.title = name + ' - CV';
  const done = () => { document.title = old; m.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); setTimeout(() => window.print(), 80);
}

/* ---------- Premium: template preview modal + notify-me via Formspree + server-verified checkout ---------- */
let fdb = null, pi = 0; const PREM = TPL.filter(t => t.prem);
function initFirebase() { if (fdb || !window.firebase) return fdb; try { if (!firebase.apps.length) firebase.initializeApp(CFG.firebase); fdb = firebase.firestore(); } catch { fdb = null; } return fdb; }
function showPm(i) {
  pi = (i + PREM.length) % PREM.length; const t = PREM[pi], has = S.f.fullName.trim() || S.secs.some(x => body(x)), box = $('#pmBox'), w = box.clientWidth || 300;
  $('#pmTpl').textContent = t.name; $('#pmCount').textContent = `Design ${pi + 1} of ${PREM.length}`; $('#pmCap').textContent = has ? 'Previewed with your details' : 'Example content';
  box.style.height = Math.round(w * 0.9) + 'px'; $('#pmPrevIn').style.transform = `scale(${w / 794})`; $('#pmPrevIn').innerHTML = renderCV(has ? S : SAMPLE, t.id);
}
function openPremium(t) {
  $('#pmPrice').textContent = CFG.priceLabel; $('#pmPay').textContent = 'Unlock all 8 for ' + CFG.priceLabel;
  $('#pmPay').hidden = !CFG.paymentsEnabled; $('#pmNotify').hidden = CFG.paymentsEnabled; $('#pmNotifyBtn').hidden = CFG.paymentsEnabled || !$('#pmForm').hidden;
  $('#pmMsg').textContent = ''; $('#pm').classList.add('open'); document.body.style.overflow = 'hidden'; showPm(PREM.findIndex(x => x.id === t.id)); $('#pmClose').focus();
}
function closePremium() { $('#pm').classList.remove('open'); document.body.style.overflow = ''; const el = document.querySelector('.tpl[data-id="' + PREM[pi].id + '"]'); el && el.focus(); }
$('#pm').addEventListener('click', e => { if (e.target.id === 'pm' || e.target.closest('[data-close]')) closePremium(); });
$('#pmPrev').addEventListener('click', () => showPm(pi - 1)); $('#pmNext').addEventListener('click', () => showPm(pi + 1));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#pm').classList.contains('open')) closePremium(); });
$('#pmNotifyBtn').addEventListener('click', () => { $('#pmForm').hidden = false; $('#pmNotifyBtn').hidden = true; $('#pmEmail').focus(); });
$('#pmForm').addEventListener('submit', async e => {
  e.preventDefault(); const em = $('#pmEmail').value.trim().toLowerCase(), err = $('#pmErr'), btn = $('#pmSend'); err.textContent = ''; $('#pmEmail').removeAttribute('aria-invalid');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) || em.length > 120) { $('#pmEmail').setAttribute('aria-invalid', 'true'); err.textContent = 'Enter a valid email address, e.g. name@example.com'; return; }
  if (!$('#pmConsent').checked) { err.textContent = 'Please tick the box so we may email you about this.'; return; }
  if ($('#pmGot').value) return;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Sending…';
  try {
    const r = await fetch(CFG.formspree, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: em, _subject: 'CV Builder: notify me when premium templates are available', interest: 'Premium CV templates (all 8 designs, ' + CFG.priceLabel + ' once-off)', template_viewed: PREM[pi].name, source: 'Fives Dev CV Builder', consent: 'Agreed to be emailed about premium templates' }) });
    if (!r.ok) throw new Error('bad status');
    $('#pmForm').hidden = true; $('#pmMsg').innerHTML = ic('check') + ' Thank you! You are on the list. We will email <b>' + esc(em) + '</b> when the premium templates are available.'; $('#pmMsg').className = 'ok';
  } catch { err.textContent = navigator.onLine === false ? 'You appear to be offline. Please reconnect and try again.' : 'Sorry, we could not send your request. Please try again in a moment.'; }
  btn.disabled = false; btn.textContent = 'Notify me';
});
/* Verified purchase flow: needs backend/functions deployed. Entitlement is read ONLY from Firestore doc written by the payment webhook. */
async function loadAuth() {
  const add = src => new Promise((r, j) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = j; document.head.appendChild(s); });
  await add('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js'); await add('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'); await add('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js'); await add('https://www.gstatic.com/firebasejs/10.12.2/firebase-functions-compat.js');
  initFirebase(); firebase.auth().onAuthStateChanged(u => { if (!u) { S.premium = false; drawTpls(); drawCV(); return; } fdb.doc('entitlements/' + u.uid).onSnapshot(d => { S.premium = !!(d.exists && d.data().premium === true); drawTpls(); drawCV(); if (S.premium && /paid=1/.test(location.search)) toast('Payment confirmed. All premium templates are unlocked'); }); });
}
$('#pmPay').addEventListener('click', async () => {
  const b = $('#pmPay'); b.disabled = true; b.innerHTML = '<span class="spin"></span> Please wait…';
  try { if (!firebase.auth().currentUser) await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());
    const r = await firebase.app().functions().httpsCallable('createCheckout')({ returnUrl: location.origin + location.pathname + '?paid=1' }); location.href = r.data.url; }
  catch { $('#pmMsg').textContent = 'Could not start checkout. Please try again.'; b.disabled = false; b.textContent = 'Unlock all 8 for ' + CFG.priceLabel; }
});

/* ---------- Init ---------- */
document.querySelectorAll('[data-f]').forEach(i => i.addEventListener('input', () => { S.f[i.dataset.f] = i.value; drawCV(); autosave(); }));
$('#fitBtn').addEventListener('click', jobFit);
$('#pdfBtn').addEventListener('click', exportPDF);
$('#saveBtn').addEventListener('click', () => save(true));
$('#clearBtn').addEventListener('click', () => { if (!confirm('Clear your saved draft and all fields on this device?')) return; try { localStorage.removeItem(CFG.draftKey); } catch {} location.reload(); });
window.addEventListener('resize', raf(() => { fit(); sizeThumbs(); }));
const restored = restore();
document.querySelectorAll('[data-f]').forEach(i => i.value = S.f[i.dataset.f]);
buildTpls(); buildCareers(); drawSecs(); drawCareer(); drawTpls(); drawCV();
if (!restored) setStatus('Changes save automatically on this device', 1);
if (CFG.paymentsEnabled) loadAuth().catch(() => {});
$('#pdfReadyX').addEventListener('click', () => $('#pdfReady').hidden = true);
document.querySelectorAll('.js-price').forEach(e => e.textContent = CFG.priceLabel);
$('#zoomBtn').addEventListener('click', () => { zoomed = !zoomed; $('#zoomBtn').setAttribute('aria-pressed', zoomed); $('#zoomBtn').lastChild.textContent = zoomed ? ' Fit page' : ' Zoom'; fit(); });
const grid = $('.cvb-grid'), UIK = 'fd_cv_ui', ui = { pane: 'edit', y: { edit: 0, preview: 0, fit: 0 } };
let busy = false, busyT; const hold = ms => { busy = true; clearTimeout(busyT); busyT = setTimeout(() => { busy = false; saveUI(); }, ms); };
const persist = () => { try { sessionStorage.setItem(UIK, JSON.stringify(ui)); } catch {} };
function saveUI() { if (busy) return; ui.y[grid.dataset.pane] = window.scrollY; persist(); }
function setPane(p, go) {
  if (go && p !== grid.dataset.pane) { ui.y[grid.dataset.pane] = window.scrollY; hold(350); }
  grid.dataset.pane = p; ui.pane = p;
  document.querySelectorAll('.mnav [data-pane]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pane === p));
  if (p === 'preview') { fit(); sizeThumbs(); }
  if (go) { persist(); requestAnimationFrame(() => window.scrollTo(0, ui.y[p] > 0 ? ui.y[p] : $('#builder').offsetTop - 8)); }
}
document.querySelectorAll('.mnav [data-pane]').forEach(b => b.addEventListener('click', () => setPane(b.dataset.pane, true)));
let st; window.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(saveUI, 150); }, { passive: true });
window.addEventListener('pagehide', saveUI); document.addEventListener('visibilitychange', () => { if (document.hidden) saveUI(); });
$('#navPdf').addEventListener('click', exportPDF);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
setPane('edit'); sizeThumbs(); fit();
(function restoreUI() {
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (!nav || !['reload', 'back_forward'].includes(nav.type)) return;
  try { const d = JSON.parse(sessionStorage.getItem(UIK) || 'null'); if (!d) return; ui.y = { edit: +d.y?.edit || 0, preview: +d.y?.preview || 0, fit: +d.y?.fit || 0 };
    const want = { ...ui.y }, pane = ['preview', 'fit'].includes(d.pane) ? d.pane : 'edit', go = () => { setPane(pane); window.scrollTo(0, want[pane] || 0); hold(600); };
    go(); setTimeout(go, 120); if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); } catch {}
})();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fit(); sizeThumbs(); });
})();
