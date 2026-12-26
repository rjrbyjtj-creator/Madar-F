(() => {
const css = `.mfx .a{transform-box:view-box;transform-origin:center}
.m-bob{animation:mbob 1.4s ease-in-out infinite}.m-pulse{animation:mpulse 1.5s ease-in-out infinite}.m-wig{animation:mwig 1.6s ease-in-out infinite}.m-orb{animation:morb 1.8s linear infinite}.m-draw{stroke-dasharray:100;animation:mdraw 2.2s ease-in-out infinite}
@keyframes mbob{50%{transform:translateY(-2px)}}@keyframes mpulse{50%{transform:scale(1.14);opacity:.55}}@keyframes mwig{25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}
@keyframes morb{0%,100%{transform:translate(1.6px,0)}25%{transform:translate(0,1.6px)}50%{transform:translate(-1.6px,0)}75%{transform:translate(0,-1.6px)}}@keyframes mdraw{0%{stroke-dashoffset:100}60%,100%{stroke-dashoffset:0}}
.ai-status-wrap .ais-step.past .mfx *{animation:none!important}
.mfx-e{display:inline-block;width:1.25em;height:1.25em;vertical-align:-.28em;margin:0 .15em}.mfx-e svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;overflow:visible}
.mfx-w{animation:mfade .5s ease both}@keyframes mfade{from{opacity:0;filter:blur(4px)}}
@media (prefers-reduced-motion:reduce){.mfx *,.mfx-w{animation:none!important}}`;
document.head.insertAdjacentHTML('beforeend', ``);
const p = (d, a) => ``;
const c = (x, y, r, a) => ``;
const I = {
think: p('M9 18h6M10 21h4') + p('M12 3a6 6 0 0 0-3 11v1h6v-1a6 6 0 0 0-3-11z', 'pulse'),
server: p('M4 4h16v6H4zM4 14h16v6H4z') + p('M7 7h.1M11 7h.1M7 17h.1M11 17h.1', 'pulse'),
desk: p('M3 11h18M5 11v9M19 11v9') + p('M8 8h8V4H8z', 'bob'),
search: `${c(10.5, 10.5, 6)}${p('M15 15l5 5')}`,
web: c(12, 12, 9) + p('M3 12h18') + p('M12 3c-6 6-6 12 0 18 6-6 6-12 0-18', 'pulse'),
read: p('M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14') + p('M6 9h3M6 13h3M15 9h3M15 13h3', 'draw'),
design: p('M4 4h11M4 9h6') + p('M9 21l1-4 8-8 3 3-8 8z', 'wig'),
review: p('M13 7h8M13 17h8') + p('M3 7l2 2 4-4M3 17l2 2 4-4', 'draw'),
print: p('M7 8V3h10v5M8 17H4V8h16v9h-4') + p('M8 14h8v7H8z', 'bob'),
write: p('M4 17l1-4 10-10 3 3L8 16z', 'wig') + p('M4 21h16', 'draw'),
tool: p('M15 4a5 5 0 0 0-5 7l-7 7 3 3 7-7a5 5 0 0 0 7-6l-3 3-3-1-1-3z', 'wig'),
code: p('M8 7l-5 5 5 5M16 7l5 5-5 5') + p('M13.5 5l-3 14', 'pulse'),
data: p('M3 21h18') + p('M6 18v-5M12 18V5M18 18v-9', 'bob'),
image: p('M4 5h16v14H4zM4 16l5-5 5 5 2-2 4 4') + c(15.5, 9, 1.5, 'pulse'),
files: p('M3 6h6l2 2h10v11H3z') + p('M8 14h8', 'draw'),
calendar: p('M4 6h16v14H4zM4 10h16M8 3v5M16 3v5') + p('M8 15l3 2 5-4', 'draw'),
done: c(12, 12, 9) + p('M7.5 12.5l3 3 6-7', 'draw'),
x: c(12, 12, 9) + p('M9 9l6 6M15 9l-6 6', 'draw'),
warn: p('M12 3l10 18H2z') + p('M12 10v4M12 17.5h.1', 'pulse'),
target: c(12, 12, 9) + c(12, 12, 5) + c(12, 12, 1.5, 'pulse'),
rocket: p('M12 2c5 4 5 10 2 15h-4C7 12 7 6 12 2zM10 14l-4 4v-6M14 14l4 4v-6', 'bob') + p('M12 19v3', 'pulse'),
fire: p('M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-3 0-7 2-10z', 'pulse'),
star: p('M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z', 'wig'),
spark: p('M12 3q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z', 'pulse'),
heart: p('M12 20C-4 10 6-1 12 7c6-8 16 3 0 13z', 'pulse'),
smile: c(12, 12, 9) + p('M8 14q4 4 8 0', 'draw') + p('M9 9h.1M15 9h.1')
};
const byLabel = [
[/صفحه‌آرایی/, 'print', 'دارم برگه رو خوشگلش می‌کنم'],
[/صف/, 'desk', 'دارم میز کارم رو می‌چینم'],
[/سرور|ارسال دوباره/, 'server', 'یه لحظه، دارم به سرور وصل می‌شم'],
[/تحلیل کتاب/, 'read', 'دارم کتاب و بانک سؤال رو زیر و رو می‌کنم'],
[/طراحی سؤال/, 'design', 'دارم چندتا سؤال خفن برات می‌چینم'],
[/بازبینی علمی/, 'review', 'وایسا جواب‌ها و بارم‌ها رو دوباره چک کنم'],
];
const byState = {
think: ['think', 'بذار یه کم فکر کنم…'], analyze: ['data', 'دارم سبک‌سنگینش می‌کنم'],
search: ['web', 'صبر کن، دارم تو وب سرچ می‌کنم'], read: ['read', 'دارم می‌خونمش، یه لحظه'],
write: ['write', 'خب، دارم جوابت رو می‌نویسم'], tool: ['tool', 'یه ابزار برداشتم، صبر کن'],
files: ['files', 'دارم فایل‌ها رو می‌گردم'], code: ['code', 'دارم کد می‌زنم'], run: ['tool', 'دارم اجراش می‌کنم'],
data: ['data', 'دارم عددها رو بالا پایین می‌کنم'], image: ['image', 'دارم عکس رو نگاه می‌کنم'], translate: ['web', 'دارم ترجمه‌اش می‌کنم']
};
const wrap = (k) => `${I[k]}`;
let doneAt = 0;
window.MadarFX = {
done() { doneAt = Date.now(); },
step(state, label = '') {
let [icon, text] = byState[state === 'thinking' ? 'think' : state] || byState.think;
const hit = byLabel.find(([re]) => re.test(label));
if (hit) [, icon, text] = hit;
else if (state === 'search') { const q = label.match(/«(.+)»/); if (q) text = `صبر کن، دارم سرچ می‌کنم درباره‌ی ${q[1].slice(0, 28)}`; }
else if (/برنامه/.test(label)) { icon = 'calendar'; text = 'دارم برنامه‌ات رو چک می‌کنم'; }
else if (label && !label.startsWith('در حال')) text = label;
return { key: `fx_${icon}_${text}`, icon: wrap(icon), text };
}
};
const E = { '✅': ['done', '#22a06b'], '✔️': ['done', '#22a06b'], '❌': ['x', '#e5484d'], '⚠️': ['warn', '#e8930c'], '💡': ['think', '#e8930c'], '📚': ['read', '#7c5cff'], '📖': ['read', '#7c5cff'], '📝': ['write', '#2f80ed'], '✏️': ['write', '#2f80ed'], '🔍': ['search', '#2f80ed'], '🌐': ['web', '#0090ff'], '📊': ['data', '#12a594'], '🎯': ['target', '#e5484d'], '🚀': ['rocket', '#8e4ec6'], '🔥': ['fire', '#f76808'], '⭐': ['star', '#e8930c'], '🌟': ['star', '#e8930c'], '❤️': ['heart', '#e5484d'], '📅': ['calendar', '#0090ff'], '🛠️': ['tool', '#697077'] };
const emoji = /((?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\u200D\p{Extended_Pictographic}\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*)/u;
function render(el, animate) {
if (el.dataset.fx) return; el.dataset.fx = '1';
const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], parts = [];
while (walker.nextNode()) if (!walker.currentNode.parentElement.closest('pre,code,svg,math,.katex,textarea')) nodes.push(walker.currentNode);
for (const node of nodes) {
if (!animate && !emoji.test(node.data)) continue;
const frag = document.createDocumentFragment();
node.data.split(new RegExp(`${emoji.source}|(\\s+)`, 'u')).filter(Boolean).forEach((t) => {
if (/^\s+$/.test(t) || (!animate && !emoji.test(t))) return frag.append(t);
const span = document.createElement('span');
if (emoji.test(t)) {
const [icon, color] = E[t] || (/[\u{1F600}-\u{1F64F}\u{1F642}]/u.test(t) ? ['smile', '#e8930c'] : ['spark', '#8e4ec6']);
span.className = 'mfx-e'; span.style.color = color; span.title = t;
span.innerHTML = `${I[icon]}`;
} else span.textContent = t;
parts.push(span); frag.append(span);
});
node.replaceWith(frag);
}
if (animate) {
const gap = Math.min(35, 5000 / (parts.length || 1));
parts.forEach((s, i) => { s.classList.add('mfx-w'); s.style.animationDelay = `${i * gap}ms`; });
}
}
const scan = (n) => {
if (n.nodeType !== 1) return;
const fresh = Date.now() - doneAt < 2500;
if (n.matches('.msg-reply-text')) render(n, fresh);
n.querySelectorAll('.msg-reply-text').forEach((el) => render(el, fresh));
};
new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach(scan))).observe(document.documentElement, { childList: true, subtree: true });
})();