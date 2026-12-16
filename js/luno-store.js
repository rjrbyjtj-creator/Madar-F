/* LUNO store — کاتالوگ واحد، تصاویر محصول، هدر با مگامنو، سبد و صفحه‌های فروشگاه/لابی */
(function () {
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function fa(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
function num(n) { return fa(n.toLocaleString('en-US')); }
function money(n) { return n ? num(n) + ' تومان' : 'رایگان'; }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function norm(s) { return String(s || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200f]/g, '').replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/\s+/g, ' ').trim(); }

/* ---------- دسته‌بندی‌ها و محصولات (منبع واحد برای همه‌ی بخش‌های فروشگاه) ---------- */
var CATS = [
  ['icons', 'آیکون و لوگو', 'پک آیکون، لوگوتایپ و برند', [['packs', 'پک آیکون'], ['logos', 'لوگو و برندینگ']]],
  ['uikit', 'کیت UI و فیگما', 'کامپوننت و دیزاین‌سیستم', [['system', 'دیزاین‌سیستم و فیگما'], ['mobile', 'کیت اپلیکیشن موبایل']]],
  ['templates', 'قالب و کد آماده', 'قالب سایت و داشبورد', [['dash', 'قالب داشبورد'], ['web', 'وب‌سایت و فروشگاه']]],
  ['edu', 'آموزش و منابع', 'جزوه و بسته‌های آموزشی', [['notes', 'جزوه و راهنما'], ['exams', 'بانک سؤال و آزمون']]],
  ['ai', 'پرامپت و ابزار AI', 'محتوا و ابزار هوش مصنوعی', [['prompts', 'پک پرامپت'], ['kits', 'کیت رابط AI']]]
].map(function (c) { return { id: c[0], n: c[1], d: c[2], subs: c[3].map(function (s) { return { id: s[0], n: s[1] }; }) }; });
var CAT = {}; CATS.forEach(function (c) { CAT[c.id] = c; c.sub = {}; c.subs.forEach(function (s) { c.sub[s.id] = s; }); });

/* [id، دسته، زیردسته، عنوان، قیمت، قیمت قبل، امتیاز، تعداد خرید، فرمت‌ها، طرح تصویر، پالت، توضیح] */
var P = [
  ['i240', 'icons', 'packs', 'پک ۲۴۰ آیکون دو‌رنگ رابط کاربری', 270000, 360000, 4.9, 480, 'SVG,Figma,React', 'icons', 0, '۲۴۰ آیکون دو‌رنگ روی شبکه ۲۴ پیکسلی؛ همراه فایل فیگما با Variables، SVG بهینه و کامپوننت‌های React.'],
  ['i1200', 'icons', 'packs', 'پک ۱,۲۰۰ آیکون مینیمال رابط کاربری', 185000, 245000, 4.9, 410, 'SVG,Figma', 'icons', 3, 'مجموعه‌ی بزرگ آیکون‌های مینیمال برای وب و اپلیکیشن، در دسته‌بندی‌های موضوعی.'],
  ['i220', 'icons', 'packs', 'پک ۲۲۰ آیکون استارتاپی و فین‌تک', 0, 0, 4.9, 920, 'SVG', 'icons', 2, 'پک رایگان آیکون برای صفحه‌های مالی و استارتاپی؛ مناسب شروع و تست کیفیت لونو.'],
  ['brand', 'icons', 'logos', 'کیت کامل هویت بصری استارتاپ', 475000, 680000, 4.9, 210, 'AI,Figma', 'logo', 5, 'لوگو، پالت رنگ، تایپوگرافی و راهنمای برندینگ به‌صورت فایل لایه‌باز.'],
  ['logo150', 'icons', 'logos', 'بسته ۱۵۰ لوگوتایپ مینیمال', 145000, 0, 4.8, 310, 'SVG,AI', 'logo', 1, '۱۵۰ لوگوتایپ و نشان آماده‌ی ویرایش برای برندهای کوچک و استارتاپ‌ها.'],
  ['mock', 'icons', 'logos', 'پکیج موکاپ و پرزنتیشن برند', 540000, 0, 4.9, 260, 'PSD,Figma', 'logo', 4, 'موکاپ‌های واقعی و قالب ارائه برای نمایش حرفه‌ای هویت بصری.'],
  ['ds380', 'uikit', 'system', 'دیزاین‌سیستم جامع فیگما با ۳۸۰ کامپوننت RTL', 380000, 0, 4.9, 340, 'Figma', 'figma', 3, 'کامپوننت‌های راست‌به‌چپ با متغیرهای رنگ و تایپوگرافی آماده.'],
  ['al', 'uikit', 'system', 'پک فیگما با Auto Layout و متغیر رنگی', 260000, 0, 4.8, 180, 'Figma', 'figma', 0, 'کامپوننت‌های واکنش‌گرا با Auto Layout و Variables برای تغییر یک‌جای تم.'],
  ['fin', 'uikit', 'mobile', 'کیت اپلیکیشن مالی و کیف پول', 290000, 340000, 4.7, 210, 'Figma,SVG', 'phone', 2, 'صفحه‌های کامل اپلیکیشن بانکی و کیف پول با آیکون‌های اختصاصی.'],
  ['shopapp', 'uikit', 'mobile', 'کیت موبایل فروشگاه و سبد خرید', 330000, 0, 4.8, 130, 'Figma', 'phone', 4, 'مسیر کامل خرید در اپلیکیشن: جستجو، محصول، سبد و پرداخت.'],
  ['admin', 'templates', 'dash', 'قالب داشبورد مدیریت LUNO Admin (۴۲ صفحه)', 490000, 610000, 4.9, 520, 'React,HTML', 'dash', 1, '۴۲ صفحه با تم روشن و تیره، نمودار تعاملی و کامپوننت‌های کاملاً فارسی.'],
  ['dashrtl', 'templates', 'dash', 'قالب داشبورد مدیریتی راست‌چین', 395000, 495000, 4.8, 300, 'HTML,Tailwind', 'dash', 0, 'قالب سبک و واکنش‌گرا برای پنل مدیریت، با چیدمان راست‌چین.'],
  ['saas', 'templates', 'web', 'لندینگ‌پیج استارتاپ‌های SaaS فارسی', 310000, 0, 4.8, 140, 'HTML,Tailwind', 'web', 3, 'صفحه‌ی فرود آماده با بخش‌های قیمت‌گذاری، ویژگی‌ها و پرسش‌های متداول.'],
  ['shop', 'templates', 'web', 'قالب فروشگاهی مدرن لونو', 420000, 0, 4.8, 290, 'HTML,Tailwind', 'web', 5, 'قالب فروشگاه محصولات دیجیتال با دسته‌بندی، سبد خرید و صفحه‌ی محصول.'],
  ['notes', 'edu', 'notes', 'جزوه کامل طراحی رابط کاربری', 180000, 0, 4.7, 260, 'PDF', 'book', 5, 'جزوه‌ی مرحله‌به‌مرحله‌ی UI همراه تمرین و نمونه‌ی پروژه.'],
  ['fa-free', 'edu', 'notes', 'راهنمای جامع طراحی سیستم‌های فارسی', 0, 0, 4.8, 710, 'PDF', 'book', 2, 'راهنمای رایگان طراحی رابط‌های فارسی و راست‌چین.'],
  ['mp', 'edu', 'exams', 'بسته جامع سؤالات ریاضی و فیزیک', 170000, 200000, 4.8, 340, 'PDF', 'exam', 3, 'آزمون‌های طبقه‌بندی‌شده همراه پاسخنامه‌ی تشریحی.'],
  ['exam', 'edu', 'exams', 'بانک سؤالات امتحانی با پاسخنامه تشریحی', 150000, 0, 4.7, 220, 'PDF', 'exam', 0, 'سؤال‌های امتحانی هر مبحث به‌همراه راه‌حل گام‌به‌گام.'],
  ['pr120', 'ai', 'prompts', 'مجموعه ۱۲۰ پرامپت حرفه‌ای AI', 200000, 250000, 4.8, 390, 'PDF,Notion', 'chat', 1, '۱۲۰ پرامپت آزموده برای طراحی، محتوا و برنامه‌نویسی.'],
  ['aichat', 'ai', 'kits', 'رابط کاربری چت‌بات و دستیار AI', 270000, 0, 4.7, 160, 'Figma,React', 'chat', 4, 'رابط آماده‌ی چت‌بات با حالت‌های بارگذاری، خطا و پاسخ‌های غنی.']
].map(function (a, i) {
  var o = { id: a[0], c: a[1], s: a[2], t: a[3], p: a[4], o: a[5], r: a[6], n: a[7], f: a[8].split(','), m: a[9], k: a[10], d: a[11], w: i };
  o.disc = o.o ? Math.round((o.o - o.p) / o.o * 100) : 0;
  o.hay = norm([o.t, o.d, o.f.join(' '), CAT[o.c].n, CAT[o.c].sub[o.s].n].join(' '));
  return o;
});
var BY = {}; P.forEach(function (p) { BY[p.id] = p; });
var FULL = { i240: 'product.html' }; /* محصول‌هایی که صفحه‌ی کامل اختصاصی دارند */
function top(fn, n) { return P.filter(fn || function () { return true; }).sort(function (a, b) { return b.n - a.n; }).slice(0, n || 99); }
function inCat(c, s) { return P.filter(function (p) { return p.c === c && (!s || p.s === s); }); }

/* ---------- تصاویر محصول (SVG تولیدشده، قابل جایگزینی با عکس واقعی از طریق p.img) ---------- */
var PAL = [['#fdebd8', '#f9c79a', '#ef7d22'], ['#fbeee2', '#f3cfb0', '#d9772b'], ['#e8f3ec', '#c3e0cd', '#2f8f5b'], ['#eaedf6', '#c9d1ea', '#4a5fb8'], ['#fdeee8', '#f6c3b0', '#d9572b'], ['#f6efe2', '#e6d2a8', '#b8842a']];
var G = [
  '<circle r="9" fill="~a" opacity=".25"/><circle r="9" fill="none" stroke="~i" stroke-width="2.6"/><circle r="3" fill="~a"/>',
  '<path d="M0-11l3.2 6.8 7.4 1-5.4 5.1 1.4 7.4L0 7.8l-6.6 3.5 1.4-7.4-5.4-5.1 7.4-1z" fill="~a" stroke="~i" stroke-width="2" stroke-linejoin="round"/>',
  '<path d="M0 10C-14-1-9-11 0-5 9-11 14-1 0 10z" fill="~a" stroke="~i" stroke-width="2.4" stroke-linejoin="round"/>',
  '<path d="M3-11L-7 1h7l-3 10L8-2H1z" fill="~a" stroke="~i" stroke-width="2.2" stroke-linejoin="round"/>',
  '<path d="M-10-7h20v13H-2l-6 5v-5h-2z" fill="~a" fill-opacity=".3" stroke="~i" stroke-width="2.4" stroke-linejoin="round"/>',
  '<circle r="10" fill="none" stroke="~i" stroke-width="2.4"/><path d="M-3-5l8 5-8 5z" fill="~a"/>',
  '<rect x="-10" y="-10" width="8" height="8" rx="2" fill="~a"/><rect x="2" y="-10" width="8" height="8" rx="2" fill="none" stroke="~i" stroke-width="2.2"/><rect x="-10" y="2" width="8" height="8" rx="2" fill="none" stroke="~i" stroke-width="2.2"/><rect x="2" y="2" width="8" height="8" rx="2" fill="~a"/>',
  '<circle r="10" fill="~a" opacity=".25"/><path d="M-5 0l4 4 7-8" fill="none" stroke="~i" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  '<circle cy="-5" r="5" fill="~a"/><path d="M-10 11c0-6 4-9 10-9s10 3 10 9z" fill="none" stroke="~i" stroke-width="2.4" stroke-linejoin="round"/>',
  '<path d="M-11-9h4l3 14h11l2-10h-15" fill="~a" fill-opacity=".3" stroke="~i" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="-2" cy="10" r="1.8" fill="~i"/><circle cx="8" cy="10" r="1.8" fill="~i"/>',
  '<path d="M-8 4V-2a8 8 0 0 1 16 0v6l2 3h-20z" fill="~a" fill-opacity=".3" stroke="~i" stroke-width="2.2" stroke-linejoin="round"/><circle cy="10" r="2.2" fill="~i"/>',
  '<path d="M-8-11h10l7 7v15h-17z" fill="~a" fill-opacity=".25" stroke="~i" stroke-width="2.2" stroke-linejoin="round"/><path d="M-4 2h8M-4 6h6" stroke="~i" stroke-width="2" stroke-linecap="round"/>'
];
var WIN = '<defs><clipPath id="w"><rect x="40" y="36" width="320" height="228" rx="16"/></clipPath></defs><g filter="url(#s)"><rect x="40" y="36" width="320" height="228" rx="16" fill="#fff"/><g clip-path="url(#w)"><rect x="40" y="36" width="320" height="26" fill="#f1e6da"/><circle cx="56" cy="49" r="4" fill="~a"/><circle cx="68" cy="49" r="4" fill="~i" opacity=".3"/>';
var M = {
  icons: function () { var o = ''; for (var j = 0; j < 3; j++) for (var i = 0; i < 4; i++) o += '<g transform="translate(' + (72 + i * 66) + ' ' + (52 + j * 66) + ')" filter="url(#s)"><rect width="58" height="58" rx="15" fill="#fff"/><g transform="translate(29 29)">' + G[j * 4 + i] + '</g></g>'; return o; },
  logo: function () { return '<g filter="url(#s)"><g transform="translate(150 140) rotate(-9)"><rect x="-100" y="-62" width="200" height="124" rx="14" fill="~i"/><path d="M-44 12l26-34 26 34z" fill="~a"/><rect x="-70" y="30" width="80" height="7" rx="3.5" fill="#fff" opacity=".6"/></g><g transform="translate(238 158) rotate(6)"><rect x="-105" y="-66" width="210" height="132" rx="14" fill="#fff"/><circle cx="-62" cy="-26" r="17" fill="~a"/><circle cx="-48" cy="-26" r="17" fill="~i" opacity=".85"/><rect x="-80" y="12" width="110" height="9" rx="4.5" fill="~i"/><rect x="-80" y="30" width="78" height="6" rx="3" fill="#cdb9a6"/><rect x="-80" y="43" width="92" height="6" rx="3" fill="#e6d8c9"/></g></g>'; },
  figma: function () { return '<g filter="url(#s)"><rect x="70" y="46" width="260" height="208" rx="16" fill="#fff"/><rect x="86" y="62" width="96" height="72" rx="10" fill="~a"/><rect x="194" y="62" width="120" height="32" rx="8" fill="~i"/><rect x="194" y="102" width="120" height="32" rx="8" fill="~a" opacity=".35"/><circle cx="104" cy="176" r="14" fill="~a"/><circle cx="134" cy="176" r="14" fill="~i"/><circle cx="164" cy="176" r="14" fill="#f6c9a0"/><rect x="194" y="160" width="120" height="30" rx="15" fill="none" stroke="~i" stroke-width="3"/><rect x="86" y="206" width="228" height="30" rx="8" fill="~i" opacity=".08"/></g><path d="M292 196v44l11-10 8 17 8-4-8-16 14-1z" fill="~i" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>'; },
  phone: function () { return '<g filter="url(#s)"><rect x="138" y="20" width="124" height="262" rx="26" fill="~i"/><rect x="146" y="28" width="108" height="246" rx="20" fill="#fff"/><rect x="158" y="44" width="84" height="46" rx="12" fill="~a"/><circle cx="174" cy="67" r="10" fill="#fff"/><rect x="190" y="58" width="42" height="6" rx="3" fill="#fff"/><rect x="190" y="70" width="28" height="5" rx="2.5" fill="#fff" opacity=".7"/><rect x="158" y="100" width="40" height="40" rx="10" fill="~a" opacity=".25"/><rect x="202" y="100" width="40" height="40" rx="10" fill="~i" opacity=".12"/><rect x="158" y="150" width="84" height="14" rx="7" fill="~i" opacity=".1"/><rect x="158" y="172" width="64" height="14" rx="7" fill="~i" opacity=".1"/><rect x="158" y="196" width="84" height="36" rx="12" fill="~a" opacity=".2"/><rect x="158" y="244" width="84" height="20" rx="10" fill="~i"/></g><g filter="url(#s)"><rect x="44" y="70" width="84" height="56" rx="14" fill="#fff"/><circle cx="68" cy="98" r="12" fill="~a"/><rect x="88" y="90" width="30" height="6" rx="3" fill="~i"/><rect x="88" y="102" width="20" height="5" rx="2.5" fill="~i" opacity=".4"/></g><g filter="url(#s)"><rect x="272" y="168" width="84" height="56" rx="14" fill="#fff"/><rect x="284" y="182" width="60" height="8" rx="4" fill="~i"/><rect x="284" y="198" width="40" height="8" rx="4" fill="~a"/></g>'; },
  dash: function () { return WIN + '<rect x="296" y="62" width="64" height="202" fill="~i"/><rect x="306" y="78" width="44" height="8" rx="4" fill="#fff" opacity=".85"/><rect x="306" y="98" width="36" height="6" rx="3" fill="#fff" opacity=".4"/><rect x="306" y="114" width="40" height="6" rx="3" fill="#fff" opacity=".4"/><rect x="56" y="76" width="68" height="44" rx="10" fill="~a"/><rect x="132" y="76" width="68" height="44" rx="10" fill="~a" opacity=".35"/><rect x="208" y="76" width="68" height="44" rx="10" fill="~i" opacity=".12"/><g fill="~a"><rect x="62" y="206" width="18" height="40" rx="4"/><rect x="88" y="186" width="18" height="60" rx="4" opacity=".6"/><rect x="114" y="170" width="18" height="76" rx="4"/><rect x="140" y="196" width="18" height="50" rx="4" opacity=".6"/><rect x="166" y="160" width="18" height="86" rx="4"/><rect x="192" y="180" width="18" height="66" rx="4" opacity=".6"/></g><path d="M62 150c40-30 60 10 100-14s70 4 114-12" fill="none" stroke="~i" stroke-width="3" stroke-linecap="round"/></g></g>'; },
  web: function () { return WIN + '<rect x="40" y="62" width="320" height="92" fill="~a" opacity=".22"/><rect x="236" y="80" width="100" height="12" rx="6" fill="~i"/><rect x="262" y="100" width="74" height="8" rx="4" fill="~i" opacity=".4"/><rect x="276" y="122" width="60" height="20" rx="10" fill="~a"/><rect x="64" y="76" width="96" height="66" rx="12" fill="~i" opacity=".85"/><rect x="56" y="170" width="88" height="76" rx="10" fill="~i" opacity=".08"/><rect x="156" y="170" width="88" height="76" rx="10" fill="~i" opacity=".08"/><rect x="256" y="170" width="88" height="76" rx="10" fill="~i" opacity=".08"/><rect x="64" y="178" width="72" height="34" rx="7" fill="~a"/><rect x="164" y="178" width="72" height="34" rx="7" fill="~a" opacity=".5"/><rect x="264" y="178" width="72" height="34" rx="7" fill="~i" opacity=".7"/><rect x="64" y="222" width="50" height="7" rx="3.5" fill="~i" opacity=".5"/><rect x="164" y="222" width="50" height="7" rx="3.5" fill="~i" opacity=".5"/><rect x="264" y="222" width="50" height="7" rx="3.5" fill="~i" opacity=".5"/></g></g>'; },
  book: function () { return '<g filter="url(#s)"><rect x="112" y="46" width="196" height="214" rx="12" fill="~i"/><rect x="100" y="38" width="196" height="214" rx="12" fill="#fff"/><path d="M252 38v50l13-10 13 10V38z" fill="~a"/><rect x="120" y="64" width="110" height="12" rx="6" fill="~i"/><rect x="120" y="86" width="70" height="8" rx="4" fill="~i" opacity=".4"/><circle cx="170" cy="150" r="34" fill="~a" opacity=".3"/><path d="M170 116a34 34 0 0 1 34 34h-34z" fill="~a"/><rect x="120" y="204" width="150" height="7" rx="3.5" fill="~i" opacity=".15"/><rect x="120" y="220" width="110" height="7" rx="3.5" fill="~i" opacity=".15"/></g>'; },
  exam: function () { var r = ''; for (var k = 0; k < 4; k++) { var y = -60 + k * 42; r += '<rect x="-70" y="' + y + '" width="24" height="24" rx="7" fill="none" stroke="~i" stroke-width="3"/><path d="M-64 ' + (y + 12) + 'l5 5 10-12" fill="none" stroke="~a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="-34" y="' + (y + 3) + '" width="100" height="7" rx="3.5" fill="~i" opacity=".28"/><rect x="-34" y="' + (y + 15) + '" width="64" height="6" rx="3" fill="~i" opacity=".15"/>'; } return '<g filter="url(#s)"><g transform="translate(180 150) rotate(-5)"><rect x="-92" y="-112" width="184" height="224" rx="12" fill="#fff"/><rect x="-70" y="-96" width="90" height="10" rx="5" fill="~i"/>' + r + '</g></g><g transform="translate(312 226) rotate(38)" filter="url(#s)"><rect x="-6" y="-62" width="12" height="92" rx="3" fill="~a"/><path d="M-6 30h12l-6 14z" fill="~i"/></g>'; },
  chat: function () { return '<g filter="url(#s)"><rect x="60" y="52" width="190" height="64" rx="20" fill="~i"/><rect x="80" y="74" width="120" height="8" rx="4" fill="#fff" opacity=".85"/><rect x="80" y="92" width="80" height="8" rx="4" fill="#fff" opacity=".5"/><rect x="150" y="136" width="190" height="84" rx="20" fill="#fff"/><circle cx="178" cy="162" r="12" fill="~a"/><rect x="198" y="154" width="120" height="8" rx="4" fill="~i" opacity=".5"/><rect x="198" y="170" width="100" height="8" rx="4" fill="~i" opacity=".25"/><rect x="198" y="186" width="70" height="8" rx="4" fill="~i" opacity=".25"/></g><path d="M300 48l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="~a"/><path d="M92 244l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="~a" opacity=".7"/>'; }
};
var CV = {};
function cover(p) {
  if (p.img) return p.img;
  if (CV[p.id]) return CV[p.id];
  var c = PAL[p.k % PAL.length], A = c[2], I = '#2b2523';
  var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient><filter id="s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#2b2523" flood-opacity=".2"/></filter></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="352" cy="36" r="112" fill="' + A + '" opacity=".13"/><circle cx="30" cy="282" r="92" fill="' + A + '" opacity=".11"/>' + M[p.m]().replace(/~a/g, A).replace(/~i/g, I) + '</svg>';
  return (CV[p.id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));
}

/* ---------- جستجو و فیلتر ---------- */
function find(o) {
  var list = P.filter(function (p) {
    return (!o.cat || o.cat === 'all' || p.c === o.cat) && (!o.sub || p.s === o.sub) && (!o.disc || p.disc) && (!o.free || !p.p);
  });
  var q = norm(o.q);
  if (q) {
    var t = q.split(' ');
    var all = list.filter(function (p) { return t.every(function (w) { return p.hay.indexOf(w) > -1; }); });
    list = all.length ? all : list.filter(function (p) { return t.some(function (w) { return p.hay.indexOf(w) > -1; }); });
  }
  var S = { pop: function (a, b) { return b.n - a.n; }, new: function (a, b) { return b.w - a.w; }, asc: function (a, b) { return a.p - b.p; }, desc: function (a, b) { return b.p - a.p; } };
  return list.sort(S[o.sort] || S.pop);
}
function url(o) {
  var a = [];
  ['cat', 'sub', 'q', 'discount', 'free', 'sort'].forEach(function (k) { if (o[k]) a.push(k + '=' + encodeURIComponent(o[k])); });
  return 'store.html' + (a.length ? '?' + a.join('&') : '');
}

/* ---------- سبد خرید (localStorage؛ مشترک با کل سایت) ---------- */
var KEY = 'luno-cart-v1'; /* همان کلید و قالب cart.html تا سبد فروشگاه و صفحه‌ی سبد خرید یکی باشند */
function cartGet() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(function (i) { return i && i.id; }) : []; } catch (e) { return []; } }
function cartSet(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} badge(); }
function inCart(id) { return cartGet().some(function (i) { return i.id === id; }); }
function addCart(id, lic) {
  var a = cartGet(), p = BY[id], c = lic === 'c' && p.p;
  if (!a.some(function (i) { return i.id === id; })) {
    a.push({ id: id, kind: 'product', title: p.t, category: CAT[p.c].n, price: c ? p.p * 2 : p.p, personal: p.p, commercial: p.p * 2, license: c ? 'commercial' : 'personal' });
    cartSet(a);
  }
}
function badge() { var n = cartGet().length; $$('.cb').forEach(function (b) { b.textContent = fa(n); b.hidden = !n; }); $$('[data-add]').forEach(function (b) { var on = inCart(b.dataset.add); b.classList.toggle('in', on); b.textContent = on ? '✓ در سبد' : '+ سبد'; }); }
var tt;
function toast(msg, link) {
  var t = $('#tst'); if (!t) return;
  t.innerHTML = esc(msg) + (link ? ' <a href="cart.html">مشاهده سبد خرید</a>' : ''); t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 3200);
}

/* ---------- کارت و مودال محصول ---------- */
function card(p) {
  var c = CAT[p.c];
  return '<article class="pc"><a class="pc-i" data-q="' + p.id + '" href="store.html?open=' + p.id + '" aria-label="' + esc(p.t) + '"><img src="' + cover(p) + '" alt="' + esc(p.t) + '" loading="lazy">' + (p.disc ? '<span class="pc-d">' + fa(p.disc) + '٪</span>' : '') + '<span class="pc-f">' + p.f.join(' · ') + '</span></a><div class="pc-b"><div class="pc-m"><a href="' + url({ cat: c.id }) + '">' + c.n + '</a><span>' + fa(p.r) + '</span></div><h3 class="pc-t" data-q="' + p.id + '">' + esc(p.t) + '</h3><div class="pc-p"><div>' + (p.o ? '<s>' + num(p.o) + '</s>' : '') + '<b class="' + (p.p ? '' : 'fr') + '">' + money(p.p) + '</b></div><button class="add" data-add="' + p.id + '">+ سبد</button></div></div></article>';
}
function grid(list) { return '<div class="g">' + list.map(card).join('') + '</div>'; }
var cur = null, lic = 'p';
function qvPrice() {
  var p = cur, k = lic === 'c' ? 2 : 1;
  $('#md-pr').innerHTML = '<b>' + money(p.p * k) + '</b>' + (p.o ? '<s>' + num(p.o * k) + '</s>' : '');
}
function openQ(id) {
  var p = BY[id]; if (!p) return; cur = p; lic = 'p';
  var c = CAT[p.c], s = c.sub[p.s];
  $('#md-b').innerHTML = '<button class="md-x" id="md-x" aria-label="بستن">×</button><img src="' + cover(p) + '" alt="' + esc(p.t) + '"><div class="md-i"><div class="pc-m"><a href="' + url({ cat: c.id, sub: s.id }) + '">' + c.n + ' › ' + s.n + '</a><span>' + fa(p.r) + ' · ' + fa(p.n) + ' خرید</span></div><h3>' + esc(p.t) + '</h3><p>' + esc(p.d) + '</p>' + (FULL[p.id] ? '<a class="chip" style="display:inline-block;margin-bottom:1rem" href="' + FULL[p.id] + '">مشاهده صفحه‌ی کامل محصول ‹</a>' : '') + '<div class="chips">' + p.f.map(function (f) { return '<span class="chip">' + f + '</span>'; }).join('') + '</div>' +
    (p.p ? '<div class="lic"><label><span><input type="radio" name="lic" value="p" checked> لایسنس شخصی</span></label><label><span><input type="radio" name="lic" value="c"> لایسنس تجاری</span></label></div>' : '') +
    '<div class="md-pr" id="md-pr"></div><div class="md-a"><button class="btn" id="md-add">' + (p.p ? 'افزودن به سبد' : 'دریافت رایگان') + '</button><button class="btn o" id="md-buy">ادامه به سبد خرید</button></div></div>';
  qvPrice(); $('#md').classList.add('on'); $('#md-x').focus();
}
function closeQ() { $('#md').classList.remove('on'); }

/* ---------- هدر + مگامنو ---------- */
var IC = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>'
};
function pane(c) {
  var t = top(function (p) { return p.c === c.id; }, 1)[0];
  return '<div class="mm-h"><div><h3>' + c.n + '</h3><p>' + c.d + '</p></div><a href="' + url({ cat: c.id }) + '">مشاهده همه‌ی ' + fa(inCat(c.id).length) + ' محصول ‹</a></div><div class="mm-b"><div class="mm-cols">' +
    c.subs.map(function (s) {
      return '<div><a href="' + url({ cat: c.id, sub: s.id }) + '">' + s.n + '<small>' + fa(inCat(c.id, s.id).length) + ' محصول</small></a><ul>' +
        top(function (p) { return p.c === c.id && p.s === s.id; }, 3).map(function (p) { return '<li><a data-q="' + p.id + '" href="store.html?open=' + p.id + '">' + esc(p.t) + '</a></li>'; }).join('') + '</ul></div>';
    }).join('') + '</div><a class="mm-f" data-q="' + t.id + '" href="store.html?open=' + t.id + '"><img src="' + cover(t) + '" alt=""><div><small>پرفروش‌ترین این دسته</small><b>' + esc(t.t) + '</b><span>' + money(t.p) + '</span></div></a></div>';
}
function header(active) {
  var nl = [['lobby', 'شروع خرید', 'store-lobby.html'], ['offers', 'شگفت‌انگیزها', 'store.html#offers'], ['best', 'پرفروش‌ترین‌ها', 'store.html#best'], ['disc', 'تخفیف‌دارها', 'store.html?discount=1'], ['free', 'رایگان‌ها', 'store.html?free=1'], ['icons', 'کتابخانه آیکون', 'icons/index.html'], ['plans', 'پلن‌های اشتراک', 'plans.html'], ['ai', 'دستیار هوشمند', 'داشبورد/چت بات.html'], ['home', 'صفحه اصلی', 'home.html']];
  return '<header class="hd" id="hd"><div class="wrap hd-top"><a class="hd-logo" href="home.html" aria-label="صفحه اصلی لونو"><img src="assets/luno-logo.svg" alt="LUNO"></a><div class="sr"><form action="store.html">' + IC.search + '<input name="q" placeholder="جستجو در محصولات، آیکون‌ها و قالب‌ها..." autocomplete="off" aria-label="جستجو در محصولات"></form><div class="sg" hidden></div></div><div class="hd-act"><a class="ib" href="لاگین و ثبت نام/لاگین.html">' + IC.user + '<span>ورود | ثبت‌نام</span></a><a class="ib" href="cart.html" aria-label="سبد خرید">' + IC.cart + '<span class="cb" hidden>۰</span></a></div></div>' +
    '<div class="hd-bot"><div class="wrap"><nav class="nav" aria-label="منوی فروشگاه"><a class="mb" id="mb" href="store.html?cat=all" aria-haspopup="true" aria-expanded="false">' + IC.menu + 'دسته‌بندی محصولات</a><i class="sep"></i>' +
    nl.map(function (n) { return '<a class="nl' + (n[0] === active ? ' on' : '') + '" href="' + n[2] + '">' + n[1] + '</a>'; }).join('') + '</nav><a class="sell" href="admin/index.html">در لونو بفروشید ↗</a></div></div>' +
    '<div class="mm" id="mm"><div class="mm-in"><div class="mm-c">' + CATS.map(function (c, i) { return '<a class="c' + (i ? '' : ' on') + '" data-c="' + c.id + '" href="' + url({ cat: c.id }) + '"><img src="' + cover(top(function (p) { return p.c === c.id; }, 1)[0]) + '" alt=""><span>' + c.n + '</span><i>‹</i></a>'; }).join('') + '<div class="mm-q"><a href="store.html?discount=1">٪ تخفیف‌دارها</a><a href="store.html?free=1">＋ منابع رایگان</a><a href="store.html?cat=all">همه محصولات</a></div></div><div class="mm-p" id="mm-p">' + pane(CATS[0]) + '</div></div></div></header><div class="bk" id="bk"></div>';
}
function footer() {
  return '<footer class="ft"><div class="wrap"><div class="ft-t"><div><img src="assets/luno-logo.svg" alt="LUNO" style="height:2.8rem;filter:brightness(0) invert(1)"><p style="margin-top:1rem;max-width:34rem">یک دنیای دیجیتال برای یادگیری، خلاقیت و پیشرفت؛ ابزارها، آموزش‌ها و محصولات دیجیتال در یک جا.</p></div><div><h4>فروشگاه</h4><ul>' + CATS.map(function (c) { return '<li><a href="' + url({ cat: c.id }) + '">' + c.n + '</a></li>'; }).join('') + '</ul></div><div><h4>آموزش و هوش مصنوعی</h4><ul><li><a href="داشبورد/چت بات.html">دستیار هوشمند LUNO</a></li><li><a href="داشبورد/داشبورد آموزشی جدید.html">پنل آموزشی</a></li><li><a href="articles/index.html">مقالات و راهنماها</a></li><li><a href="plans.html">پلن‌های اشتراک</a></li></ul></div><div><h4>حساب کاربری و پشتیبانی</h4><ul><li><a href="cart.html">سبد خرید</a></li><li><a href="لاگین و ثبت نام/لاگین.html">ورود و ثبت‌نام</a></li><li><a href="about.html#contact">پشتیبانی ۲۴/۷</a></li><li><a href="about.html#faq">سؤالات متداول</a></li></ul></div></div><div class="ft-b"><span>© ۲۰۲۶ تمامی حقوق برای پلتفرم دیجیتال LUNO محفوظ است.</span><span><a href="terms.html">قوانین و مقررات</a> · <a href="terms.html#sec-6">حریم خصوصی</a></span></div></div></footer><div class="md" id="md"><div class="md-b" id="md-b" role="dialog" aria-modal="true"></div></div><div class="tst" id="tst" role="status"></div>';
}
function suggest(inp, box) {
  inp.addEventListener('input', function () {
    var q = inp.value.trim();
    if (!q) { box.hidden = true; return; }
    var r = find({ q: q }).slice(0, 5);
    box.innerHTML = r.map(function (p) { return '<a data-q="' + p.id + '" href="store.html?open=' + p.id + '"><img src="' + cover(p) + '" alt=""><span>' + esc(p.t) + '<small>' + CAT[p.c].n + ' · ' + money(p.p) + '</small></span></a>'; }).join('') + '<a class="all" href="' + url({ q: q }) + '">مشاهده همه‌ی نتایج «' + esc(q) + '» ‹</a>';
    box.hidden = false;
  });
  document.addEventListener('click', function (e) { if (!box.contains(e.target) && e.target !== inp) box.hidden = true; });
}
function mount(active) {
  $('#luno-hd').outerHTML = header(active);
  $('#luno-ft').outerHTML = footer();
  var mm = $('#mm'), mb = $('#mb'), bk = $('#bk'), t;
  function open() { clearTimeout(t); mm.classList.add('on'); bk.classList.add('on'); mb.setAttribute('aria-expanded', 'true'); }
  function shut() { clearTimeout(t); mm.classList.remove('on'); bk.classList.remove('on'); mb.setAttribute('aria-expanded', 'false'); }
  function later() { clearTimeout(t); t = setTimeout(shut, 180); }
  [mb, mm].forEach(function (el) { el.addEventListener('mouseenter', open); el.addEventListener('mouseleave', later); });
  mb.addEventListener('focus', open);
  mb.addEventListener('click', function (e) { if (window.matchMedia('(hover:none)').matches) { e.preventDefault(); mm.classList.contains('on') ? shut() : open(); } });
  bk.addEventListener('click', shut);
  $$('.mm-c a.c').forEach(function (a) {
    function sel() { $$('.mm-c a.c').forEach(function (x) { x.classList.toggle('on', x === a); }); $('#mm-p').innerHTML = pane(CAT[a.dataset.c]); }
    a.addEventListener('mouseenter', sel); a.addEventListener('focus', sel);
  });
  suggest($('.sr input'), $('.sg'));
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { shut(); closeQ(); } });
  document.addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]'), a = e.target.closest('[data-add]');
    if (q) { e.preventDefault(); shut(); openQ(q.dataset.q); }
    else if (a) { addCart(a.dataset.add); toast('«' + BY[a.dataset.add].t + '» به سبد اضافه شد.', 1); }
    else if (e.target.id === 'md' || e.target.id === 'md-x') closeQ();
    else if (e.target.id === 'md-add') { addCart(cur.id, lic); closeQ(); toast('به سبد خرید اضافه شد.', 1); }
    else if (e.target.id === 'md-buy') { addCart(cur.id, lic); location.href = 'cart.html'; }
  });
  document.addEventListener('change', function (e) { if (e.target.name === 'lic') { lic = e.target.value; qvPrice(); } });
  window.addEventListener('storage', badge);
  badge();
  var o = new URLSearchParams(location.search).get('open'); if (o) openQ(o);
}

/* ---------- صفحه‌ی فروشگاه ---------- */
function steps(pre) {
  pre = pre || '';
  var s = [['انتخاب دسته‌بندی', 'از منوی دسته‌بندی یا جستجو', pre + '#cats'], ['انتخاب محصول', 'مقایسه و دیدن جزئیات', pre + '#best'], ['سبد خرید', 'لایسنس و کد تخفیف', 'cart.html'], ['دانلود آنی', 'بعد از پرداخت', 'cart.html']];
  return '<nav class="path" aria-label="مسیر خرید">' + s.map(function (x, i) { return '<a href="' + x[2] + '"><b>' + fa(i + 1) + '</b><span>' + x[0] + '<small>' + x[1] + '</small></span></a>'; }).join('') + '</nav>';
}
var SL = [
  { t: 'ابزارها، قالب‌ها و فایل‌های آماده برای ساخت سریع‌تر', d: 'پک آیکون، هویت بصری، قالب وب و بسته‌های آموزشی؛ دسته‌بندی‌شده و آماده‌ی دانلود آنی.', ids: ['i240', 'admin', 'ds380'], bg: 'linear-gradient(120deg,#221c19,#5a3216)', h: url({ cat: 'all' }), l: 'مشاهده همه‌ی محصولات' },
  { t: 'قالب و کد آماده برای راه‌اندازی در یک روز', d: 'داشبورد مدیریتی، لندینگ و فروشگاه با چیدمان راست‌چین و کدی که می‌شود دست‌کاری کرد.', ids: ['admin', 'saas', 'shop'], bg: 'linear-gradient(120deg,#1f2747,#3f4f9a)', h: url({ cat: 'templates' }), l: 'مشاهده قالب‌ها' },
  { t: 'پرامپت و رابط آماده برای محصول‌های هوش مصنوعی', d: 'از ۱۲۰ پرامپت آزموده تا کیت رابط چت‌بات؛ همه‌چیز برای شروع سریع.', ids: ['pr120', 'aichat', 'i1200'], bg: 'linear-gradient(120deg,#3a1d12,#c2561f)', h: url({ cat: 'ai' }), l: 'مشاهده محصولات AI' }
];
function home(app) {
  var cs = [{ n: 'همه محصولات', h: url({ cat: 'all' }), p: BY.i240 }].concat(CATS.map(function (c) { return { n: c.n, h: url({ cat: c.id }), p: top(function (p) { return p.c === c.id; }, 1)[0] }; }), [{ n: 'تخفیف‌دارها', h: url({ discount: 1 }), p: BY.brand }, { n: 'منابع رایگان', h: url({ free: 1 }), p: BY.i220 }]);
  var offers = P.filter(function (p) { return p.disc; }).sort(function (a, b) { return b.disc - a.disc; }).slice(0, 4);
  app.innerHTML =
    '<div class="wrap"><section class="hero" id="hero" aria-label="پیشنهاد ویژه"></section><div class="dots" id="dots"></div>' + steps() +
    '<section class="sec" id="cats"><div class="sh"><div><h2>دسته‌بندی محصولات</h2><p>محصول موردنظرت را مستقیم پیدا کن</p></div></div><div class="cats">' + cs.map(function (c) { return '<a href="' + c.h + '"><img src="' + cover(c.p) + '" alt=""><span>' + c.n + '</span></a>'; }).join('') + '</div></section>' +
    '<section class="offers" id="offers"><div class="sh"><div><h2>پیشنهادهای شگفت‌انگیز <span class="tm" id="tm">۰۰ : ۰۰ : ۰۰</span></h2><p>تخفیف‌ها تا پایان امروز</p></div><a class="more" href="store.html?discount=1">مشاهده همه ‹</a></div>' + grid(offers) + '</section>' +
    '<section class="sec" id="best"><div class="sh"><div><h2>پرفروش‌ترین محصولات</h2><p>بر اساس تعداد خرید در لونو</p></div><div class="chips" id="tabs"><button class="chip on" data-t="all">همه</button>' + CATS.map(function (c) { return '<button class="chip" data-t="' + c.id + '">' + c.n + '</button>'; }).join('') + '</div></div><div id="bestg"></div></section>' +
    CATS.map(function (c) {
      return '<section class="sec" id="cat-' + c.id + '"><div class="sh"><div><h2>' + c.n + '</h2><p>' + c.d + '</p></div><div class="chips">' + c.subs.map(function (s) { return '<a class="chip" href="' + url({ cat: c.id, sub: s.id }) + '">' + s.n + '</a>'; }).join('') + '<a class="more" href="' + url({ cat: c.id }) + '">مشاهده همه‌ی ' + fa(inCat(c.id).length) + ' محصول ‹</a></div></div>' + grid(top(function (p) { return p.c === c.id; }, 4)) + '</section>';
    }).join('') +
    '<div class="trust"><div><b>دانلود آنی</b><span>لینک فایل بلافاصله بعد از پرداخت</span></div><div><b>به‌روزرسانی دائمی</b><span>فایل‌های جدید هر بسته بدون هزینه</span></div><div><b>لایسنس تجاری</b><span>برای پروژه‌های شخصی و مشتریان</span></div><div><b>پشتیبانی نصب</b><span>پاسخ‌گویی سریع از طریق تیکت</span></div></div></div>';
  var i = 0, h = $('#hero'), dots = $('#dots'), timer;
  dots.innerHTML = SL.map(function (s, k) { return '<button aria-label="اسلاید ' + fa(k + 1) + '"></button>'; }).join('');
  function show(k) {
    i = (k + SL.length) % SL.length; var s = SL[i]; h.style.background = s.bg;
    h.innerHTML = '<div class="tx"><h1>' + s.t + '</h1><p>' + s.d + '</p><a class="btn" href="' + s.h + '">' + s.l + ' ←</a></div><div class="vs" aria-hidden="true">' + s.ids.map(function (id) { return '<img src="' + cover(BY[id]) + '" alt="">'; }).join('') + '</div>';
    $$('button', dots).forEach(function (b, n) { b.classList.toggle('on', n === i); });
  }
  $$('button', dots).forEach(function (b, n) { b.addEventListener('click', function () { show(n); }); });
  show(0);
  if (!window.matchMedia('(prefers-reduced-motion:reduce)').matches) { timer = setInterval(function () { if (!document.hidden && !h.matches(':hover')) show(i + 1); }, 6500); }
  function best(t) { $('#bestg').innerHTML = grid(top(function (p) { return t === 'all' || p.c === t; }, 8)); badge(); }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; $$('#tabs .chip').forEach(function (x) { x.classList.toggle('on', x === b); }); best(b.dataset.t); });
  best('all');
  function tick() { var n = new Date(), e = new Date(n); e.setHours(23, 59, 59, 999); var s = Math.max(0, Math.floor((e - n) / 1000)), z = function (v) { return fa(v < 10 ? '0' + v : v); }; $('#tm').textContent = z(s / 3600 | 0) + ' : ' + z(s % 3600 / 60 | 0) + ' : ' + z(s % 60); }
  tick(); setInterval(tick, 1000);
}
function listing(app, q) {
  var o = { cat: q.get('cat') || '', sub: q.get('sub') || '', q: q.get('q') || '', disc: q.get('discount'), free: q.get('free'), sort: q.get('sort') || 'pop' };
  if (o.cat && !CAT[o.cat]) o.cat = 'all';
  var c = CAT[o.cat], s = c && c.sub[o.sub];
  var title = o.q ? 'نتایج جستجو برای «' + esc(o.q) + '»' : o.disc ? 'محصولات تخفیف‌دار' : o.free ? 'منابع رایگان' : s ? s.n : c ? c.n : 'همه محصولات';
  var list = find(o);
  var tabs = [['همه', url({})]].concat(CATS.map(function (x) { return [x.n, url({ cat: x.id })]; }), [['تخفیف‌دارها', url({ discount: 1 })], ['رایگان', url({ free: 1 })]]);
  var on = o.disc ? 'تخفیف‌دارها' : o.free ? 'رایگان' : c ? c.n : (o.q ? '' : 'همه');
  app.innerHTML = '<div class="wrap"><nav class="bc" aria-label="مسیر صفحه"><a href="home.html">لونو</a>›<a href="store.html">فروشگاه</a>' + (c ? '›<a href="' + url({ cat: c.id }) + '">' + c.n + '</a>' : '') + (s ? '›<b>' + s.n + '</b>' : '') + (!c && !s ? '›<b>' + title + '</b>' : '') + '</nav><div class="sh"><div><h1 style="font-size:2.8rem">' + title + '</h1><p>' + fa(list.length) + ' محصول' + (o.q && !list.length ? '' : '') + '</p></div></div>' +
    '<div class="chips">' + tabs.map(function (t) { return '<a class="chip' + (t[0] === on ? ' on' : '') + '" href="' + t[1] + '">' + t[0] + '</a>'; }).join('') + '</div>' +
    (c ? '<div class="chips" style="margin-top:.8rem"><a class="chip' + (s ? '' : ' on') + '" href="' + url({ cat: c.id }) + '">همه‌ی ' + c.n + '</a>' + c.subs.map(function (x) { return '<a class="chip' + (s && s.id === x.id ? ' on' : '') + '" href="' + url({ cat: c.id, sub: x.id }) + '">' + x.n + ' (' + fa(inCat(c.id, x.id).length) + ')</a>'; }).join('') + '</div>' : '') +
    '<div class="bar"><span></span><label>مرتب‌سازی: <select id="so"><option value="pop">پرفروش‌ترین</option><option value="new">جدیدترین</option><option value="asc">ارزان‌ترین</option><option value="desc">گران‌ترین</option></select></label></div>' +
    (list.length ? grid(list) : '<div class="empty"><h2>محصولی پیدا نشد</h2><p style="margin:.6rem 0 1.6rem;color:#6a5d56">عبارت دیگری را امتحان کن یا از دسته‌بندی‌ها شروع کن.</p><a class="btn" href="store.html">بازگشت به فروشگاه</a></div>') + '</div>';
  var so = $('#so'); so.value = o.sort; so.addEventListener('change', function () { var u = new URL(location.href); u.searchParams.set('sort', so.value); location.href = u; });
  document.title = 'LUNO — ' + title.replace(/&[^;]+;/g, '');
}
function jump() {
  try {
    var h = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (h) window.scrollTo(0, h.getBoundingClientRect().top + (window.pageYOffset || 0) - 130);
  } catch (e) {}
}
function store() {
  mount('');
  var app = $('#app'), q = new URLSearchParams(location.search);
  if (['cat', 'sub', 'q', 'discount', 'free'].some(function (k) { return q.has(k); })) listing(app, q); else home(app);
  badge();
  jump(); window.addEventListener('hashchange', jump);
}
/* ---------- صفحه‌ی لابی ---------- */
function lobby() {
  mount('lobby');
  var app = $('#app');
  var tags = ['داشبورد', 'فیگما', 'آیکون', 'لوگو', 'پرامپت', 'فروشگاه'];
  app.innerHTML = '<div class="wrap"><section class="lb"><h1>دنبال چه محصولی در فروشگاه هستی؟</h1><p>نام قالب، کیت طراحی، پک آیکون یا فایل آموزشی را جستجو کن؛ نتیجه‌ها مستقیم در فروشگاه باز می‌شوند.</p><div class="sr"><form action="store.html"><select name="cat" aria-label="دسته‌بندی"><option value="all">همه دسته‌ها</option>' + CATS.map(function (c) { return '<option value="' + c.id + '">' + c.n + '</option>'; }).join('') + '</select><input name="q" placeholder="مثلاً: داشبورد، آیکون، فیگما..." autocomplete="off" aria-label="جستجو"><button type="submit">جستجو</button></form><div class="sg" hidden></div></div><div class="chips"><span style="color:#cbb9aa">پرطرفدار:</span>' + tags.map(function (t) { return '<a class="chip" href="' + url({ q: t }) + '">' + t + '</a>'; }).join('') + '</div></section>' +
    steps('store.html') +
    '<section class="sec"><div class="sh"><div><h2>همه‌ی دسته‌بندی‌ها</h2><p>هر دسته را باز کن و محصولاتش را ببین</p></div></div><div class="ct">' + CATS.map(function (c) { var l = inCat(c.id), mn = Math.min.apply(null, l.map(function (p) { return p.p; })); return '<a href="' + url({ cat: c.id }) + '"><img src="' + cover(top(function (p) { return p.c === c.id; }, 1)[0]) + '" alt=""><div><b>' + c.n + '</b><span>' + fa(l.length) + ' محصول' + (mn ? ' · از ' + money(mn) : ' · شامل رایگان') + '</span></div></a>'; }).join('') + '</div></section>' +
    '<section class="sec"><div class="sh"><div><h2>پیشنهادی برای شما</h2><p>منتخب لونو در هر دسته</p></div><a class="more" href="store.html">مشاهده همه در فروشگاه ‹</a></div>' + grid(['i240', 'admin', 'ds380', 'pr120'].map(function (id) { return BY[id]; })) + '</section>' +
    '<section class="sec"><div class="sh"><div><h2>تازه‌های فروشگاه</h2><p>آخرین محصولات اضافه‌شده</p></div><a class="more" href="store.html?sort=new&cat=all">همه‌ی تازه‌ها ‹</a></div>' + grid(P.slice().sort(function (a, b) { return b.w - a.w; }).slice(0, 4)) + '</section>' +
    '<div class="cta"><div><h3>آماده‌ای تمام فروشگاه را ببینی؟</h3><p>همه‌ی محصولات دسته‌بندی‌شده‌اند و با فیلتر و مرتب‌سازی پیدا می‌شوند.</p></div><a class="btn" href="store.html">ورود به فروشگاه ←</a></div></div>';
  suggest($('.lb .sr input'), $('.lb .sg'));
  badge();
}
window.LUNO = { store: store, lobby: lobby, products: P, cats: CATS };
})();