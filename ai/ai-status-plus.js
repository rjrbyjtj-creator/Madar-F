(() => {
'use strict';
const style = document.createElement('style');
style.id = 'madar-fx-style';
style.textContent = [
'.mfx .a{transform-box:view-box;transform-origin:center}',
'.mfx .land{animation:mfLand 2s linear infinite}',
'@keyframes mfLand{to{transform:translateX(-18px)}}',
'.m-bob{animation:mfBob 1.4s ease-in-out infinite}.m-pulse{animation:mfPulse 1.5s ease-in-out infinite}.m-wig{animation:mfWig 1.6s ease-in-out infinite}.m-draw{stroke-dasharray:100;animation:mfDraw 2.2s ease-in-out infinite}',
'@keyframes mfBob{50%{transform:translateY(-2px)}}@keyframes mfPulse{50%{transform:scale(1.14);opacity:.55}}@keyframes mfWig{25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}@keyframes mfDraw{0%{stroke-dashoffset:100}60%,100%{stroke-dashoffset:0}}',
'.ai-status-wrap .ais-step.past .mfx *{animation:none!important}',
'.mfx-e{display:inline-block;width:1.2em;height:1.2em;vertical-align:-.25em;margin:0 .12em}.mfx-e svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
'.mfx-char{display:inline-block;opacity:0;animation:mfType .34s cubic-bezier(.2,.7,.2,1) forwards}.mfx-space{white-space:pre}',
'@keyframes mfType{from{opacity:0;filter:blur(1.5px);transform:translateY(2px)}to{opacity:1;filter:blur(0);transform:translateY(0)}}',
'@media(prefers-reduced-motion:reduce){.mfx *,.mfx-char{animation:none!important;opacity:1!important;filter:none!important;transform:none!important}}'
].join('');
(document.head || document.documentElement).appendChild(style);
const p = (d,m) => '<path class="a' + (m ? ' m-' + m : '') + '" d="' + d + '"/>';
const c = (x,y,r,m) => '<circle class="a' + (m ? ' m-' + m : '') + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
const land=[-18,0,18,36].map(k=>'<path d="M'+(k+8)+' 2c-1 4 4 3 3 6s-6 2-8 1M'+(k+20)+' 12c-5-1-7 2-4 4s0 4 0 7"/>').join('');
const I = {
think:p('M9 18h6M10 21h4')+p('M12 3a6 6 0 0 0-3 11v1h6v-1a6 6 0 0 0-3-11z','pulse'),
server:p('M4 4h16v6H4zM4 14h16v6H4z')+p('M7 7h.1M11 7h.1M7 17h.1M11 17h.1','pulse'),
desk:p('M3 11h18M5 11v9M19 11v9')+p('M8 8h8V4H8z','bob'),
search:c(10.5,10.5,6)+p('M15 15l5 5'),
web:'<clipPath id="g"><circle cx="12" cy="12" r="9"/></clipPath>'+c(12,12,9)+'<g clip-path="url(#g)"><g class="land">'+land+'</g></g>',
read:p('M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14')+p('M6 9h3M6 13h3M15 9h3M15 13h3','draw'),
design:p('M4 4h11M4 9h6')+p('M9 21l1-4 8-8 3 3-8 8z','wig'),
review:p('M13 7h8M13 17h8M3 7l2 2 4-4M3 17l2 2 4-4','draw'),
print:p('M7 8V3h10v5M8 17H4V8h16v9h-4M8 14h8v7H8z','bob'),
write:p('M4 17l1-4 10-10 3 3L8 16zM4 21h16','wig'),
tool:p('M15 4a5 5 0 0 0-5 7l-7 7 3 3 7-7a5 5 0 0 0 7-6l-3 3-3-1-1-3z','wig'),
code:p('M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14','pulse'),
data:p('M3 21h18M6 18v-5M12 18V5M18 18v-9','bob'),
image:p('M4 5h16v14H4zM4 16l5-5 5 5 2-2 4 4')+c(15.5,9,1.5,'pulse'),
files:p('M3 6h6l2 2h10v11H3zM8 14h8','draw'),
calendar:p('M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 15l3 2 5-4','draw'),
done:c(12,12,9)+p('M7.5 12.5l3 3 6-7','draw'),
x:c(12,12,9)+p('M9 9l6 6M15 9l-6 6','draw'),
warn:p('M12 3l10 18H2zM12 10v4M12 17.5h.1','pulse'),
target:c(12,12,9)+c(12,12,5)+c(12,12,1.5,'pulse'),
rocket:p('M12 2c5 4 5 10 2 15h-4C7 12 7 6 12 2zM10 14l-4 4v-6M14 14l4 4v-6M12 19v3','bob'),
fire:p('M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-6 0 2 1 3 2 3 2-3 0-7 2-10z','pulse'),
star:p('M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z','wig'),
spark:p('M12 3q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9z','pulse'),
heart:p('M12 20C-4 10 6-1 12 7c6-8 16 3 0 13z','pulse'),
smile:c(12,12,9)+p('M8 14q4 4 8 0M9 9h.1M15 9h.1','draw')
};
const byLabel=[
[/صفحه‌آرایی/,'print','دارم برگه رو مرتب و آماده می‌کنم'],
[/صف/,'desk','دارم میز کارم رو می‌چینم'],
[/سرور|ارسال دوباره/,'server','یه لحظه، دارم به سرور وصل می‌شم'],
[/تحلیل کتاب/,'read','دارم کتاب و بانک سؤال رو بررسی می‌کنم'],
[/طراحی سؤال/,'design','دارم سؤال‌ها رو طراحی می‌کنم'],
[/بازبینی علمی/,'review','دارم جواب‌ها رو دوباره بررسی می‌کنم']
];
const byState={
search:['web','جست‌وجوی وب'],read:['read','خواندن نتایج وب'],
files:['files','خواندن فایل‌ها'],code:['code','اجرای کد'],
run:['tool','اجرای ابزار'],tool:['tool','استفاده از ابزار'],
image:['image','ساخت تصویر'],translate:['web','ترجمه با ابزار']
};
const toolStates=new Set(['search','read','files','code','run','tool','image','translate']);
const emojiMap={'✅':['done','#22a06b'],'✔️':['done','#22a06b'],'❌':['x','#e5484d'],'⚠️':['warn','#e8930c'],'💡':['think','#e8930c'],'📚':['read','#7c5cff'],'📖':['read','#7c5cff'],'📝':['write','#2f80ed'],'✏️':['write','#2f80ed'],'🔍':['search','#2f80ed'],'🌐':['web','#0090ff'],'📊':['data','#12a594'],'🎯':['target','#e5484d'],'🚀':['rocket','#8e4ec6'],'🔥':['fire','#f76808'],'⭐':['star','#e8930c'],'🌟':['star','#e8930c'],'❤️':['heart','#e5484d'],'📅':['calendar','#0090ff'],'🛠️':['tool','#697077']};
const emojiRe=/(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\u200D\p{Extended_Pictographic}\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*/gu;
const emojiTest=/(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)/u;
window.MadarFX={
done(){},
step(state,label){
if(!toolStates.has(state))return null;
let icon,text;
if(state==='search'){icon='web';text='جست‌وجوی وب';}
else if(state==='read'){
icon='read';
const count=(label||'').match(/(\\d+)\\s*تا نتیجه/);
text=count?'خواندن '+count[1]+' نتیجه':'خواندن نتایج وب';
}
else if(state==='files'){icon='files';text='خواندن فایل‌ها';}
else if(state==='code'){icon='code';text='اجرای کد';}
else if(state==='run'){icon='tool';text='اجرای ابزار';}
else if(state==='tool'){icon='tool';text='استفاده از ابزار';}
else if(state==='image'){icon='image';text='ساخت تصویر';}
else {icon='web';text='ترجمه با ابزار';}
return {key:'fx_'+icon+'_'+state,icon:'<g class="mfx">'+(I[icon]||I.web)+'</g>',text};
}
};
function splitLetters(str){
const units=[];
for(const ch of str){
const last=units.length-1;
if(last>=0&&(ch==='\u200c'||(ch==='ا'&&units[last]==='ل')))units[last]+=ch;
else units.push(ch);
}
const arabic=/[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
const joins=(a,b)=>!!a&&!!b&&!a.includes('\u200c')&&arabic.test(a.slice(-1))&&!'ءآأؤإاةدذرزوژ'.includes(a.slice(-1))&&arabic.test(b[0]);
return units.map((ch,i)=>(joins(units[i-1],ch)?'\u200d':'')+ch+(joins(ch,units[i+1])?'\u200d':''));
}
function animateTextNode(node){
if(!node||!node.parentNode||!node.data||!node.data.trim())return;
const parent=node.parentElement;
if(!parent||parent.closest('pre,code,svg,math,.katex,textarea,.mfx-char,.mfx-e'))return;
const tokens=node.data.split(/(\s+)/u).filter(Boolean);
const frag=document.createDocumentFragment();
let index=0;
for(const token of tokens){
if(/^\s+$/u.test(token)){const space=document.createElement('span');space.className='mfx-space';space.textContent=token;frag.append(space);continue;}
const chunks=token.split(emojiRe).filter(Boolean);
for(const chunk of chunks){
if(emojiTest.test(chunk)){
const pair=emojiMap[chunk]||['spark','#8e4ec6'];
const span=document.createElement('span');span.className='mfx-e';span.style.color=pair[1];span.setAttribute('aria-label',chunk);
span.innerHTML='<svg viewBox="0 0 24 24"><g>'+(I[pair[0]]||I.spark)+'</g></svg>';frag.append(span);
}else{
for(const char of splitLetters(chunk)){
const span=document.createElement('span');span.className='mfx-char';span.textContent=char;
span.style.animationDelay=Math.min(index*11,180)+'ms';frag.append(span);index++;
}
}
}
}
node.replaceWith(frag);
}
function scan(node){
if(node.nodeType===Node.TEXT_NODE){
const parent=node.parentElement;
if(parent&&parent.closest('.msg-reply-text'))animateTextNode(node);
return;
}
if(node.nodeType!==Node.ELEMENT_NODE)return;
const root=node.matches('.msg-reply-text')?node:node.closest('.msg-reply-text');
if(!root&&!node.querySelector('.msg-reply-text'))return;
const targets=root?[root]:Array.from(node.querySelectorAll('.msg-reply-text'));
for(const target of targets){
const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
const texts=[];while(walker.nextNode())texts.push(walker.currentNode);
texts.forEach(animateTextNode);
}
}
const observer=new MutationObserver(records=>{
for(const record of records){
if(record.type==='characterData')scan(record.target);
for(const added of record.addedNodes||[])scan(added);
}
});
observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
document.querySelectorAll('.msg-reply-text').forEach(scan);
})();