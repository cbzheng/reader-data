'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b = p => p ? `<span class="zh" lang="zh-CN">${esc(p[0])}</span><span class="en" lang="en">${esc(p[1])}</span>` : '';
const same2 = p => p[0] === p[1] ? esc(p[0]) : b(p);
const B = p => p && (p[0] || p[1]) ? `<p class="zh" lang="zh-CN">${esc(p[0])}</p><p class="en" lang="en">${esc(p[1])}</p>` : '';
const both = p => `${p[0]} ${p[1]}`;
const say = p => ({ zh: p[0], en: p[1] }[document.documentElement.dataset.lang] || both(p));
const nf = n => n == null ? '' : Number(n).toLocaleString('en-US');
const big = n => n >= 1e6 ? [`${(n / 1e4).toFixed(0)} 万`, `${(n / 1e6).toFixed(1)}M`] : n >= 1e4 ? [`${(n / 1e4).toFixed(1).replace(/\.0$/, '')} 万`, `${Math.round(n / 1e3)}k`] : [nf(n), nf(n)];
const ICON = {
  read: '<path d="M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6M9 15.5h6"/>', did: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.7M12 16.4v.1"/>', got: '<path d="M4.5 19.5l1-4L16 5l3 3L8.500 18.500zM13.500 7.500l3 3"/>',
  star: '<path d="M12 4l2.500 5.200 5.700.7-4.200 3.900 1.100 5.700L12 16.700l-5.100 2.800L8 13.800 3.800 9.900l5.700-.7z"/>', note: '<path d="M5 4.500h14v10l-5 5H5zM14 19.500v-5h5M8.500 9h7M8.500 12.500h4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', left: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', right: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
  ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', ask: '<path d="M9.300 9.200a2.800 2.800 0 1 1 4 2.600c-.9.400-1.300 1-1.300 2M12 17.200v.1"/>', out: '<path d="M10 5.500H5.500v13h13V14M13.500 5.500h5v5M18.500 5.500l-8 8"/>', find: '<path d="M12 3.500a6 6 0 0 1 3.500 10.900V17h-7v-2.600A6 6 0 0 1 12 3.500zM9.500 20.500h5"/>', warn: '<path d="M12 4.500l8.500 15h-17zM12 10v4.500M12 17v.1"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- notes: this browser only ---------- */
const KEY = 'reader-data:notes'; let canStore = true;
const N = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } })();
N.items ||= {}; N.general ||= '';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(N)); canStore = true } catch (e) { canStore = false } nav() };
const note = k => N.items[k] || {};
const setNote = (k, v) => { const n = { ...note(k), ...v, at: new Date().toISOString() }; if (!n.text && !n.star && !n.pick) delete N.items[k]; else N.items[k] = n; save() };
const mine = k => { const n = note(k); return [n.star && 'star', n.text && 'note', n.pick].filter(Boolean) };

/* ---------- two collections, one browser ---------- */
const size = n => n == null ? 'u' : n < 100 ? 's' : n < 1000 ? 'm' : n < 10000 ? 'l' : 'x';
const C = {
  data: { file: 'ours', pre: '', views: ['list', 'table', 'map'], facets: {
    mine: x => mine(x.key), theme: x => [x.theme, x.theme2].filter(Boolean), mix: x => Object.keys(x.mix).filter(k => k !== 'time'), meas: x => x.meas, show: x => [x.ex && 'ex', x.find[0] && 'find', x.p201 && 'p201'].filter(Boolean),
    lang: x => [...new Set(x.langs.map(l => l.split('-')[0]))], who: x => x.who ? [x.who] : [], rand: x => x.rand === 1 || x.rand === 2 ? [String(x.rand)] : [], open: x => [x.open], size: x => x.got ? [size(x.people)] : [], field: x => [x.field] } },
  p201: { file: 'psych201', pre: 'p:', views: ['list', 'table'], facets: {
    mine: x => mine(x.key), domain: x => x.domain ? [x.domain] : [], has: x => [x.reads && 'reads', x.find[0] && 'find', x.bg.length && 'bg', x.rt && 'rt', x.ours && 'ours'].filter(Boolean), p201: x => [x.p101 ? 'old' : 'fresh'], size: x => [size(x.people)] } },
};
let META, S = { page: 'data', f: {}, q: '', v: 'list', s: 'people', d: null }, open = new Set(), lastFocus = null, order = [];

/* ---------- address ---------- */
function parse() {
  const [p, q = ''] = location.hash.replace(/^#\/?/, '').split('?'), u = new URLSearchParams(q), page = ['data', 'compare', 'p201', 'notes'].includes(p) ? p : 'data';
  S = { page, f: {}, q: u.get('q') || '', v: u.get('v') || 'list', s: u.get('s') || 'people', d: u.get('d') };
  if (C[page]) for (const k in C[page].facets) if (u.get(k)) S.f[k] = u.get(k).split(',');
}
function href(o = {}) {
  const t = { ...S, ...o }, u = new URLSearchParams();
  if (t.q) u.set('q', t.q); for (const k in t.f) if (t.f[k].length) u.set(k, t.f[k].join(',')); if (t.v !== 'list') u.set('v', t.v); if (t.s !== 'people') u.set('s', t.s); if (t.d) u.set('d', t.d);
  const q = u.toString().replace(/%2C/g, ','); return `#/${t.page}${q ? '?' + q : ''}`;
}
function go(o, push) { const h = href(o); S = { ...S, ...o }; history[push ? 'pushState' : 'replaceState'](null, '', h); }

/* ---------- filter ---------- */
const hits = (c, skip) => c.items.filter(x => (!S.q || S.q.toLowerCase().split(/\s+/).every(w => x.hay.includes(w))) && Object.entries(S.f).every(([k, v]) => k === skip || !v.length || c.facets[k](x).some(a => v.includes(a))));
const SORT = { people: (a, z) => (z.people || 0) - (a.people || 0), answers: (a, z) => (z.answers || 0) - (a.answers || 0), name: (a, z) => document.documentElement.dataset.lang === 'en' ? a.en.localeCompare(z.en) : a.zh.localeCompare(z.zh, 'zh') };
function facetHTML(c) {
  return Object.keys(c.facets).filter(k => k !== 'mine' || c.items.some(x => mine(x.key).length) || S.f.mine).map(k => {
    const on = S.f[k] || [], pool = hits(c, k), n = {}; pool.forEach(x => c.facets[k](x).forEach(v => n[v] = (n[v] || 0) + 1));
    let keys = Object.keys(L[k]).filter(v => c.all[k][v] || on.includes(v) || (k === 'mine' && n[v])); if (k === 'lang') keys.sort((a, z) => (c.all[k][z] || 0) - (c.all[k][a] || 0));
    const max = Math.max(1, ...Object.values(n)), lim = k === 'lang' ? 6 : 13, cut = keys.length > lim && !open.has(k); const shown = cut ? keys.filter((v, i) => i < lim || on.includes(v)) : keys;
    return `<fieldset><legend>${b(L.facet[k])}</legend>${shown.map(v => `<button class="opt" data-f="${k}" data-v="${v}" aria-pressed="${on.includes(v)}"${!n[v] && !on.includes(v) ? ' disabled' : ''}><span class="lab">${k === 'mix' ? `<u class="m-${v}"></u>` : ''}${b(L[k][v])}</span><span class="num">${n[v] || 0}</span><i style="width:${100 * (n[v] || 0) / max}%"></i></button>`).join('')}${keys.length > lim ? `<button class="more" data-more="${k}">${b(cut ? U.more : U.less)}</button>` : ''}</fieldset>`;
  }).join('');
}
const mixBar = (m, big) => { const t = Object.values(m).reduce((a, z) => a + z, 0); if (!t) return ''; const e = Object.keys(L.mix).filter(k => m[k]).map(k => [k, m[k]]); return `<span class="mix${big ? ' big' : ''}" role="img" aria-label="${esc(e.map(([k, v]) => `${both(L.mix[k])} ${Math.round(100 * v / t)}%`).join(', '))}">${e.map(([k, v]) => `<i class="m-${k}" style="flex-grow:${v / t}" data-tip="${esc(say(L.mix[k]))} ${v / t < .01 ? '<1' : Math.round(100 * v / t)}% · ${nf(v)}"></i>`).join('')}</span>${big ? `<ul class="key">${e.map(([k, v]) => `<li><i class="m-${k}"></i>${b(L.mix[k])} <b>${v / t < .01 ? '<1' : Math.round(100 * v / t)}%</b></li>`).join('')}</ul>` : ''}`; };
const starBtn = x => `<button class="star" data-star="${esc(x.key)}" aria-pressed="${!!note(x.key).star}" aria-label="${esc(both(U.star))}: ${esc(x.zh)}">${ic('star')}</button>`;
const ppl = x => x.people == null ? (x.got === false ? '' : `<span class="dim">${b(U.unpublished)}</span>`) : `<b>${nf(x.people)}</b> <span class="u">${b(U.people)}</span>`;
function row(x, c) {
  const k = S.page === 'data' ? [x.theme && L.theme[x.theme], x.rand === 1 && L.rand[1], x.ex && L.show.ex].filter(Boolean) : [x.domain && L.domain[x.domain], x.reads && L.has.reads].filter(Boolean);
  const say2 = i => S.page === 'data' ? [x.read[i], x.did[i]].filter(Boolean) : [x.did[i]];
  return `<li class="row${x.got === false ? ' off' : ''}"><a href="${esc(href({ d: x.id }))}" data-d="${esc(x.id)}"><h3><span class="zh" lang="zh-CN">${esc(x.zh)}</span><span class="en" lang="en">${esc(x.en)}</span></h3>
  ${[['zh', 0], ['en', 1]].map(([l, i]) => say2(i)[0] ? `<p class="${l} sum">${say2(i).map(esc).join('<span class="arr" aria-hidden="true"> → </span>')}</p>` : '').join('')}
  <p class="tags">${k.map(t => `<span>${b(t)}</span>`).join('')}${note(x.key).text ? `<span class="noted">${ic('note')}${esc(note(x.key).text.slice(0, 40))}</span>` : ''}</p></a>
  <div class="side"><span class="ppl">${x.got === false ? `<span class="dim">${b(['只有介绍', 'Description only'])}</span>` : ppl(x)}</span>${x.mix ? mixBar(x.mix) : `<span class="u">${nf(x.answers)} ${b(U.answers)}</span>`}</div>${starBtn(x)}</li>`;
}
function tableHTML(R) {
  const d = S.page === 'data', H = (k, t) => `<th${k ? ` aria-sort="${S.s === k ? (k === 'name' ? 'ascending' : 'descending') : 'none'}"` : ''}>${k ? `<button data-sort="${k}">${b(t)}</button>` : b(t)}</th>`;
  return `<div class="scroll" tabindex="0"><table><thead><tr>${H('name', U.data)}${H('', d ? U.lTheme : L.facet.domain)}${H('people', U.lPeople)}${H('answers', U.lAnswers)}${d ? H('', U.lTexts) + H('', L.facet.mix) + H('', U.lLang) + H('', U.licence) : H('', U.exps) + H('', U.inBoth)}</tr></thead><tbody>${R.map(x => `<tr><th scope="row"><a href="${esc(href({ d: x.id }))}" data-d="${esc(x.id)}"><span class="zh">${esc(x.zh)}</span><span class="en">${esc(x.en)}</span></a></th><td>${b(d ? L.theme[x.theme] : L.domain[x.domain])}</td><td class="n">${nf(x.people)}</td><td class="n">${nf(x.answers)}</td>${d ? `<td class="n">${nf(x.texts)}</td><td>${mixBar(x.mix)}</td><td>${[...new Set(x.langs.map(l => l.split('-')[0]))].map((l, i, a) => i < 2 ? b(L.lang[l] || [l, l]) : i === 2 ? `+${a.length - 2}` : '').filter(Boolean).join('<br>')}</td><td>${b(L.open[x.open])}</td>` : `<td class="n">${x.n_exp}</td><td>${b(x.p101 ? U.yes : U.no)}</td>`}</tr>`).join('')}</tbody></table></div>`;
}
function mapHTML(R) {
  const T = Object.keys(L.theme), M = ['choice', 'rating', 'text', 'action', 'score'], n = {}; let max = 1; R.forEach(x => M.forEach(m => x.mix[m] && x.theme && (n[x.theme + m] = (n[x.theme + m] || 0) + 1, max = Math.max(max, n[x.theme + m]))));
  return `<div class="scroll" tabindex="0"><table class="map"><thead><tr><td></td>${M.map(m => `<th scope="col">${b(L.mix[m])}</th>`).join('')}</tr></thead><tbody>${T.map(t => `<tr><th scope="row">${b(L.theme[t])}</th>${M.map(m => { const v = n[t + m] || 0; return `<td>${v ? `<button data-cell="${t},${m}" style="--a:${(.1 + .9 * v / max).toFixed(2)}" class="${v / max > .66 ? 'deep' : ''}" aria-label="${esc(both(L.theme[t]))}, ${esc(both(L.mix[m]))}: ${v}">${v}</button>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><p class="hint">${b(['数字是数据集的个数。点一格，看里面有哪些。', 'Numbers count data sets. Click a cell to see them.'])}</p>`;
}
function browse() {
  const c = C[S.page], d = S.page === 'data', m = d ? META.ours : META.p201, big1 = (n, t) => `<div><b>${same2(big(n))}</b><span>${b(t)}</span></div>`;
  $('#main').innerHTML = `<section class="head"><h1>${b(d ? U.h1 : U.h201)}</h1><div class="stats">${d ? big1(m.sets, U.sets) + big1(m.people, U.people) + big1(m.answers, U.answers) + big1(m.langs, U.langs) : big1(m.studies, U.studies) + big1(m.people, U.people) + big1(m.answers, U.answers)}</div></section>
  <div class="cols"><div class="rail" id="rail"><div class="railhead"><b>${b(U.filter)}</b><button data-rail>${b(U.done)}</button></div><div id="facets"></div></div>
  <section class="res"><div class="bar"><label class="find">${ic('search')}<input id="q" type="search" value="${esc(S.q)}" placeholder="${esc(say(U.search))}" aria-label="${esc(both(U.search))}"></label><button class="btn railbtn" data-rail>${ic('filter')}${b(U.filter)}</button>
  <div class="seg" role="group" aria-label="View">${c.views.map(v => `<button data-view="${v}" aria-pressed="${S.v === v}">${b(U[v])}</button>`).join('')}</div>
  <label class="sel"><span class="vh">${esc(both(U.sort))}</span><select id="sort">${[['people', U.byPeople], ['answers', U.byAnswers], ['name', U.byName]].map(([k, t]) => `<option value="${k}"${S.s === k ? ' selected' : ''}>${esc(say(t))}</option>`).join('')}</select></label></div>
  <div class="chips" id="chips"></div><div id="list"></div></section></div>`;
  refresh();
}
function refresh() {
  const c = C[S.page], R = hits(c).sort(SORT[S.s] || SORT.people); order = R.map(x => x.id); const y = $('#rail').scrollTop, act = document.activeElement, mem = act && act.dataset && act.dataset.f ? [act.dataset.f, act.dataset.v] : null;
  $('#facets').innerHTML = facetHTML(c); $('#rail').scrollTop = y; if (mem) $(`#facets [data-f="${mem[0]}"][data-v="${mem[1]}"]`)?.focus({ preventScroll: true });
  const on = Object.entries(S.f).flatMap(([k, v]) => v.map(a => `<button class="chip" data-f="${k}" data-v="${a}">${b(L[k][a])}${ic('x')}</button>`));
  $('#chips').innerHTML = `<span class="count"><b>${R.length}</b> ${b(S.page === 'data' ? U.sets : U.studies)}${S.page === 'data' && R.some(x => !x.got) ? ` <span class="u">${b([`其中 ${R.filter(x => !x.got).length} 个只有介绍`, `${R.filter(x => !x.got).length} with a description only`])}</span>` : ''}</span>${on.join('')}${on.length || S.q ? `<button class="clear" data-clear>${b(U.clear)}</button>` : ''}`;
  $$('[data-view]').forEach(e => e.setAttribute('aria-pressed', e.dataset.view === S.v));
  $('#list').innerHTML = !R.length ? `<div class="empty"><b>${b(U.none)}</b><p>${b(U.noneHint)}</p></div>` : S.v === 'table' ? tableHTML(R) : S.v === 'map' && S.page === 'data' ? mapHTML(R) : `<ul class="rows">${R.map(x => row(x, c)).join('')}</ul>`;
}

/* ---------- one data set ---------- */
const marks = t => esc(t).replace(/&lt;&lt;([\s\S]*?)&gt;&gt;/g, '<mark>$1</mark>');
const tr = (t, l, tag = 'p') => { // originals in English carry a Chinese translation, Chinese ones an English one, all others both
  if (!t) return ''; const o = (l || '').slice(0, 2), m = /^\s*EN[:：]\s*([\s\S]*?)\s*\/\s*中[:：]\s*([\s\S]*)$/.exec(t), one = (c, s) => `<${tag} class="tr ${c}" lang="${c === 'zh' ? 'zh-CN' : 'en'}">${esc(s)}</${tag}>`;
  return m ? one('zh', m[2]) + one('en', m[1]) : o === 'zh' ? one('en', t) : /[\u4e00-\u9fff]/.test(t) ? one('zh', t) : one('en', t); };
function exampleHTML(x) {
  const e = x.ex; if (!e) { const s = x.sketch; return s ? `<section><h3>${b(U.sketch)}</h3><div class="paper sk"><div class="qa"><span class="k">${b(U.question)}</span><div>${B([s.q_zh, s.q_en])}</div></div><div class="qa"><span class="k">${b(U.answer)}</span><div>${B([s.a_zh, s.a_en])}</div></div></div><p class="hint">${b(U.sketchNote)} <a href="${esc(x.url)}" target="_blank" rel="noopener">${b(U.shownAt)}</a></p></section>` : ''; }
  const o = e.opts && e.opts.length ? `<ol class="opts">${e.opts.map((t, i) => { const me = t === e.a; return `<li${me ? ' class="me"' : ''}><span>${me ? `<mark>${esc(t)}</mark>` : esc(t)}${tr(e.opts_tr?.[i], e.lang, 'small')}</span>${me ? `<em>${b(U.picked)}${e.ok == null ? '' : ` · ${b(e.ok ? U.right : U.wrong)}`}</em>` : ''}</li>`; }).join('')}</ol>` : '', inOpts = e.opts && e.opts.includes(e.a);
  const cite = [x.paper && x.paper.authors && `${x.paper.authors}${x.paper.year ? ' (' + x.paper.year + ')' : ''}`, [...new Set(x.lic.filter(l => l[1] === 1 && l[0]).map(l => l[0]))].join(', ')].filter(Boolean).join(' · ');
  return `<section><h3>${b(U.example)}</h3><div class="paper">${e.text ? `<div class="orig" lang="${esc(e.lang || '')}"><p>${esc(e.text)}</p>${tr(e.text_tr, e.lang)}</div>` : ''}${e.q ? `<div class="qa"><span class="k">${b(U.question)}</span><div><p>${esc(e.q)}</p>${tr(e.q_tr, e.lang)}</div></div>` : ''}${o}${inOpts ? '' : `<div class="qa"><span class="k">${b(U.answer)}</span><div><p><mark>${esc(e.a)}</mark>${e.ok == null ? '' : ` <em>${b(e.ok ? U.right : U.wrong)}</em>`}</p>${e.a_tr && e.a_tr !== e.a ? tr(e.a_tr, e.lang) : ''}</div></div>`}</div>${e.note[0] || e.note[1] ? `<p class="hint">${b(e.note)}</p>` : ''}<p class="hint">${esc(cite)}</p></section>`;
}
const paperHTML = p => p && p.title ? `<p class="cite"><a href="${esc(p.url || '#')}" target="_blank" rel="noopener">${esc(p.title)}</a><br>${esc([p.authors, p.year, p.venue].filter(Boolean).join(' · '))}</p>` : '';
const fact = (t, v) => v ? `<div><dt>${b(t)}</dt><dd>${v}</dd></div>` : '';
function panel() {
  const P = $('#panel'), c = C[S.page], x = S.d && c?.items.find(i => i.id === S.d), was = !P.hidden;
  if (!x) { if (was) { P.hidden = true; $('#shade').hidden = true; document.body.classList.remove('lock'); $('#main').inert = false; $('.top').inert = false; lastFocus?.isConnected && lastFocus.focus({ preventScroll: true }); } return; }
  const d = S.page === 'data', n = note(x.key), i = order.indexOf(x.id), to = j => order[j] ? `data-d="${esc(order[j])}"` : 'disabled';
  const find = `<section class="finding"><h3>${ic('find')}${b(U.finding)}</h3>${x.find[0] ? B(x.find) : `<p class="dim">${b(U.noFinding)}</p>`}${x.src === 'our_count' ? `<p class="hint">${b(U.ownCount)}</p>` : ''}${paperHTML(x.paper)}</section>`;
  const same = d ? x.p201 && `<p class="same">${b(U.sameStudy)} ${x.p201.map(k => `<a href="#/p201?d=${encodeURIComponent(k)}">Psych-201</a>`).join(', ')}</p>` : x.ours && `<p class="same">${b(U.sameStudy)}${b(['', ' '])}${x.ours.map(k => { const o = C.data.items.find(z => z.id === k); return `<a href="#/data?d=${k}">${b([o.zh, o.en])}</a>`; }).join(', ')}</p>`;
  const body = d ? `${x.got ? '' : `<p class="banner">${b(U.noGet)}</p>`}
    <div class="flow"><div>${ic('read')}<h4>${b(U.read)}</h4>${B(x.read)}</div><div>${ic('did')}<h4>${b(U.did)}</h4>${B(x.did)}</div>${Object.keys(x.mix).length ? `<div>${ic('got')}<h4>${b(U.got)}</h4><p class="bigno"><b>${same2(big(x.answers))}</b> ${b(U.answers)}</p>${mixBar(x.mix, 1)}</div>` : ''}</div>
    ${exampleHTML(x)}${find}
    ${x.caution[0] ? `<section class="care"><h3>${ic('warn')}${b(U.caution)}</h3>${B(x.caution)}</section>` : ''}
    <section><h3>${b(U.facts)}</h3><dl>${fact(U.lPeople, x.people == null ? b(U.unpublished) : nf(x.people))}${fact(U.lTexts, nf(x.texts))}${fact(U.lQuestions, nf(x.questions))}${fact(U.lLen, x.chars ? `${nf(Math.round(x.chars))} ${b(U.chars)}` : '')}${fact(U.lLang, x.langs.map(l => b(L.lang[l.split('-')[0]] || [l, l])).filter((v, k, a) => a.indexOf(v) === k).join('<span class="sep">, </span>'))}${fact(U.lWho, x.who && b(L.who[x.who]))}${fact(U.lRand, L.rand[x.rand] && b(L.rand[x.rand]))}${fact(U.lRight, x.right != null ? `${Math.round(100 * x.right)}%` : '')}${fact(U.lField, b(L.field[x.field]))}</dl></section>
    <section><h3>${b(U.licence)}</h3><ul class="lic">${[U.lt, U.lq, U.lr].map((t, k) => x.lic[k][1] === 3 ? '' : `<li class="l${x.lic[k][1]}">${ic(['x', 'ok', 'ask'][x.lic[k][1]])}<b>${b(t)}</b><span>${x.lic[k][1] === 1 && x.lic[k][0] ? esc(x.lic[k][0]) : b([U.cannot, U.can, U.unsure][x.lic[k][1]])}</span></li>`).join('')}</ul></section>${same || ''}
    <p class="src"><a class="btn" href="${esc(x.url)}" target="_blank" rel="noopener">${ic('out')}${b(U.source)}</a></p>`
  : `<div class="flow two"><div>${ic('did')}<h4>${b(U.did)}</h4>${B(x.did)}</div><div>${ic('got')}<h4>${b(U.got)}</h4><p class="bigno"><b>${same2(big(x.answers))}</b> ${b(U.answers)}</p><p><b>${nf(x.people)}</b> ${b(U.people)}</p></div></div>
    <section><h3>${b(U.transcript)}</h3><pre class="paper tx" lang="en" tabindex="0">${marks(x.ex)}</pre><p class="hint"><mark>&nbsp;&nbsp;</mark> ${b(U.mark)} · Psych-201 · Apache-2.0</p></section>${find}
    <section><h3>${b(U.facts)}</h3><dl>${fact(L.facet.domain, x.domain && b(L.domain[x.domain]))}${fact(U.exps, nf(x.n_exp))}${fact(U.inBoth, b(x.p101 ? U.yes : U.no))}${fact(U.lBg, x.bg.length ? esc(x.bg.slice(0, 8).join(', ')) : '')}</dl></section>${same || ''}`;
  P.innerHTML = `<div class="phead"><button class="ib" ${to(i - 1)} aria-label="${esc(both(U.prev))}">${ic('left')}</button><button class="ib" ${to(i + 1)} aria-label="${esc(both(U.next))}">${ic('right')}</button><span class="pos">${i >= 0 ? `${i + 1} / ${order.length}` : ''}</span>
    <div class="pick" role="group" aria-label="${esc(both(L.facet.mine))}">${['yes', 'maybe', 'no'].map(k => `<button data-pick="${k}" aria-pressed="${n.pick === k}">${b(L.mine[k])}</button>`).join('')}</div>${starBtn(x)}<button class="ib" data-close aria-label="${esc(both(U.close))}">${ic('x')}</button></div>
    <div class="pbody"><h2 id="ptitle"><span class="zh" lang="zh-CN">${esc(x.zh)}</span><span class="en" lang="en">${esc(x.en)}</span></h2><p class="tags">${[...(d ? [x.theme && ['theme', x.theme], x.theme2 && ['theme', x.theme2]] : [x.domain && ['domain', x.domain]])].filter(Boolean).map(([k, v]) => `<button data-only="${k},${v}">${b(L[k][v])}</button>`).join('')}<span class="id">${esc(x.id)}</span></p>${body}</div>
    <div class="pnote"><label for="pn">${ic('note')}<span class="vh">${esc(both(U.note))}</span></label><textarea id="pn" data-note="${esc(x.key)}" rows="${n.text ? 3 : 1}" placeholder="${esc(say(U.notePh))}">${esc(n.text || '')}</textarea><span id="ps" role="status"></span></div>`;
  P.hidden = false; $('#shade').hidden = false; document.body.classList.add('lock'); $('#main').inert = true; $('.top').inert = true; $('.pbody', P).scrollTop = 0; if (!was) P.focus({ preventScroll: true });
}

/* ---------- compare ---------- */
function compare() {
  const o = META.ours, p = META.p201, q = META.p101, cols = [[b(['这里的收集', 'This collection']), ''], ['Psych-101', ''], ['Psych-201', '']];
  const bars = (t, v, f = nf, hint) => { const m = Math.max(...v); return `<tr><th scope="row">${b(t)}${hint ? `<small>${b(hint)}</small>` : ''}</th>${v.map((a, i) => `<td class="c${i}"><b>${f(a, i)}</b><i style="width:${Math.max(a ? 1 : 0, 100 * a / m)}%"></i></td>`).join('')}</tr>`; }, line = (t, v) => `<tr><th scope="row">${b(t)}</th>${v.map(a => `<td class="w">${b(a)}</td>`).join('')}</tr>`;
  const cnt = (c, k) => { const n = {}; c.items.forEach(x => c.facets[k](x).slice(0, 1).forEach(v => n[v] = (n[v] || 0) + 1)); return Object.entries(n).sort((a, z) => z[1] - a[1]); }, dist = (c, k, page, cl) => { const e = cnt(c, k), m = e[0]?.[1] || 1; return `<ul class="dist ${cl}">${e.map(([v, n]) => `<li><a href="#/${page}?${k}=${v}"><span>${b(L[k][v])}</span><i style="--w:${(n / m).toFixed(3)}"></i><b>${n}</b></a></li>`).join('')}</ul>`; };
  const ex = ['NLEXPUN', 'PYWEBQA', 'AIPERS'].map(k => C.data.items.find(x => x.id === k)).find(x => x?.ex) || C.data.items.find(x => x.ex?.text), t = C.p201.items.find(x => x.id === 'peterson2021using') || C.p201.items[0], ov = C.data.items.filter(x => x.p201);
  $('#main').innerHTML = `<section class="head"><h1>${b(['和 Psych-101、Psych-201 有什么不同', 'How this differs from Psych-101 and Psych-201'])}</h1></section>
  <section class="cmp"><h2>${b(['先看一条记录', 'One record from each'])}</h2><div class="pair"><div><h3>${b(['这里：读文字，说出理解', 'Here: read a text, say what it means'])}</h3>${ex ? exampleHTML(ex).replace(/<h3>.*?<\/h3>/, '') : ''}<a href="#/data?d=${ex?.id}">${b([ex?.zh, ex?.en])}</a></div><div><h3>${b(['Psych-201：做任务，按键选择', 'Psych-201: do a task, press a key'])}</h3><pre class="paper tx" lang="en" tabindex="0">${marks(t.ex)}</pre><a href="#/p201?d=${esc(t.id)}">${b([t.zh, t.en])}</a></div></div><p class="hint"><mark>&nbsp;&nbsp;</mark> ${b(U.mark)}</p></section>
  <section class="cmp"><h2>${b(['规模', 'Size'])}</h2><div class="scroll" tabindex="0"><table class="vs"><thead><tr><td></td>${cols.map(c => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>
  ${bars(['数据集或实验', 'Data sets or experiments'], [o.sets, q.exp, p.exp], nf, ['Psych 两列按公开文件里的编号数；Psych-101 的论文写 160 个实验', 'Psych columns count ids in the public files; the Psych-101 paper says 160 experiments'])}${bars(['人', 'People'], [o.people, q.people, p.people], nf, ['同一个人可能参加过几项研究', 'One person may be in several studies'])}${bars(['回答', 'Answers'], [o.answers, q.answers, p.answers])}${bars(['其中三个词以上的文字', 'Of these, three words or more'], [o.w3, q.w3, p.w3], (n, i) => i && n ? b([`约 ${nf(Math.round(n / 1e3) * 1e3)}`, `about ${nf(Math.round(n / 1e3) * 1e3)}`]) : nf(n), ['Psych 两列按抽样估计', 'Both Psych columns are estimated from a sample'])}${bars(['语言', 'Languages'], [o.langs, 1, 1])}
  ${line(['人面对的是', 'People face'], [['成段的文字：新闻、故事、课文、AI 回答', 'Connected text: news, stories, study texts, AI answers'], ['任务说明和一轮轮试次', 'Task instructions and rounds of trials'], ['同左，另有少量语言和阅读任务', 'The same, plus a few language and reading tasks']])}
  ${line(['一行是', 'One row is'], [['一个人对一段文字的一个回答', 'One answer by one person about one text'], ['一个人的整场实验', 'One person’s whole session'], ['一个人的整场实验', 'One person’s whole session']])}
  ${line(['许可', 'Licence'], [['每个数据集不同，见筛选', 'Differs by data set, see the filter'], ['统一，Apache-2.0', 'One licence, Apache-2.0'], ['统一，Apache-2.0', 'One licence, Apache-2.0']])}
  <tr><th scope="row">${b(['下载', 'Download'])}</th><td class="w">${b(['到各数据集的原站', 'At each source'])}</td><td class="w"><a href="https://huggingface.co/datasets/marcelbinz/Psych-101" target="_blank" rel="noopener">Hugging Face</a></td><td class="w"><a href="https://huggingface.co/datasets/marcelbinz/Psych-201" target="_blank" rel="noopener">Hugging Face</a></td></tr></tbody></table></div></section>
  <section class="cmp"><h2>${b(['里面有什么', 'What is inside'])}</h2><div class="pair"><div><h3>${b(['这里，按主题', 'Here, by topic'])}</h3>${dist(C.data, 'theme', 'data', 'c0')}<p class="hint">${b(['每个数据集只算在第一个主题里。', 'Each data set is counted once, under its first topic.'])}</p></div><div><h3>${b(['Psych-201，按任务', 'Psych-201, by task'])}</h3>${dist(C.p201, 'domain', 'p201', 'c2')}</div></div></section>
  <section class="cmp"><h2>${b(['什么时候用哪个', 'When to use which'])}</h2><div class="pair use"><div><h3>${b(['用这里的数据', 'Use this collection'])}</h3><ul><li>${b(['想知道人怎样理解一段话，误解了什么', 'To see how people understand a passage and where they go wrong'])}</li><li>${b(['需要人自己写的解释、复述、理由', 'When you need explanations, retellings and reasons in people’s own words'])}</li><li>${b(['要比较同一内容的不同写法', 'To compare wordings of the same content'])}</li><li class="minus">${b(['格式和许可要逐个查看', 'Formats and licences must be checked one by one'])}</li></ul></div><div><h3>${b(['用 Psych-201', 'Use Psych-201'])}</h3><ul><li>${b(['想研究选择、学习、记忆、反应', 'To study choice, learning, memory and responses'])}</li><li>${b(['需要同一个人从头到尾的过程', 'When you need one person’s full course of answers'])}</li><li>${b(['想用统一格式直接训练或测试模型', 'To train or test models on one format right away'])}</li><li class="minus">${b(['很少有成段文字，几乎没有自己写的回答', 'Few connected texts, hardly any answers in people’s own words'])}</li></ul></div></div></section>
  <section class="cmp"><h2>${b([`两边都有的 ${ov.length} 个`, `The ${ov.length} found in both`])}</h2><ul class="ov">${ov.map(x => `<li><a href="#/data?d=${x.id}">${b([x.zh, x.en])}</a></li>`).join('')}</ul><p class="hint">${b(['用其中一边训练、另一边测试时，要去掉这些。', 'Leave these out when you train on one and test on the other.'])}</p></section>
  <section class="cmp"><h2>${b(['他们的论文', 'Their papers'])}</h2><div class="pair">${META.papers.map(a => `<div><h3>${esc(a.name)}</h3>${B(a.find)}${paperHTML(a)}</div>`).join('')}</div></section>`;
}

/* ---------- notes ---------- */
const findItem = k => k.startsWith('p:') ? C.p201.items.find(x => x.key === k) : C.data.items.find(x => x.key === k);
function notes() {
  const e = Object.entries(N.items).map(([k, n]) => [findItem(k), n, k]).filter(a => a[0]).sort((a, z) => (z[1].at || '').localeCompare(a[1].at || ''));
  $('#main').innerHTML = `<section class="head"><h1>${b(U.myNotes)}</h1><p class="hint">${b(canStore ? U.local : U.noStore)}</p><div class="acts"><button class="btn" data-ex="md">${b(U.exMd)}</button><button class="btn" data-ex="json">${b(U.exJson)}</button><label class="btn">${b(U.imJson)}<input type="file" accept="application/json,.json" id="imp" class="vh"></label></div></section>
  <section class="nt"><h2><label for="gen">${b(U.general)}</label></h2><textarea id="gen" rows="5" placeholder="${esc(say(U.generalPh))}">${esc(N.general)}</textarea></section>
  <section class="nt"><h2>${b(U.data)} <small>${e.length || ''}</small></h2>${e.length ? `<ul class="nl">${e.map(([x, n, k]) => `<li><div><a href="#/${k.startsWith('p:') ? 'p201' : 'data'}?d=${encodeURIComponent(x.id)}"><b>${b([x.zh, x.en])}</b></a>${n.pick ? `<span class="pk">${b(L.mine[n.pick])}</span>` : ''}</div>${starBtn(x)}<textarea data-note="${esc(k)}" rows="${Math.min(8, Math.max(2, (n.text || '').split('\n').length))}" aria-label="${esc(both(U.note))}: ${esc(x.zh)}" placeholder="${esc(say(U.notePh))}">${esc(n.text || '')}</textarea></li>`).join('')}</ul>` : `<div class="empty"><p>${b(U.noNotes)}</p></div>`}</section>`;
}
function dl(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function exportNotes(k) {
  const day = new Date().toLocaleDateString('sv'); if (k === 'json') return dl(`reader-data-notes-${day}.json`, JSON.stringify(N, null, 1), 'application/json');
  const t = [`# ${both(U.myNotes)} ${day}`, '', N.general].concat(Object.entries(N.items).map(([id, n]) => { const x = findItem(id); return x ? `\n## ${n.star ? '★ ' : ''}${x.zh} / ${x.en}\n\n${[x.url || x.paper?.url, n.pick && both(L.mine[n.pick])].filter(Boolean).join(' · ')}\n\n${n.text || ''}` : '' })); dl(`reader-data-notes-${day}.md`, t.join('\n'), 'text/markdown');
}
let toastT; const toast = p => { const t = $('#tip'); t.className = 'toast'; t.textContent = say(p); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 1800); };

/* ---------- frame ---------- */
function nav() { const n = Object.values(N.items).filter(x => x.text).length; $('#nav').innerHTML = ['data', 'p201', 'compare', 'notes'].map(k => `<a href="#/${k}"${S.page === k ? ' aria-current="page"' : ''}>${same2(U[k])}${k === 'notes' && n ? `<sup>${n}</sup>` : ''}</a>`).join(''); }
let drawn = null;
function render() {
  const d = document.documentElement; d.lang = d.dataset.lang === 'en' ? 'en' : 'zh-CN'; $$('#lang button').forEach(e => e.setAttribute('aria-pressed', e.dataset.l === d.dataset.lang)); nav();
  const wait = S.page === 'data' ? [C.data] : [C.data, C.p201]; if (wait.some(c => !c.ready)) { const bad = wait.some(c => c.failed); $('#main').innerHTML = `<div class="empty" role="status"><b>${b(bad ? ['数据没有加载成功', 'The data did not load'] : ['正在加载…', 'Loading…'])}</b>${bad ? `<p>${b(['请刷新页面再试。', 'Please reload the page.'])}</p>` : ''}</div>`; drawn = null; return; }
  const k = S.page + d.dataset.lang; if (C[S.page] && drawn === k && $('#list')) refresh(); else { ({ compare, notes }[S.page] || browse)(); if (drawn && !drawn.startsWith(S.page)) scrollTo(0, 0); } drawn = k;
  document.title = `${say(S.page === 'p201' ? ['Psych-201', 'Psych-201'] : U[S.page])} · ${say(['读者数据', 'Reader Data'])}`; panel();
}
const toggle = (k, v) => { const c = S.f[k] || [], f = { ...S.f, [k]: c.includes(v) ? c.filter(x => x !== v) : [...c, v] }; if (!f[k].length) delete f[k]; go({ f }); refresh(); };
document.addEventListener('click', ev => {
  const t = ev.target.closest('button,a'); if (ev.target.id === 'shade') return closeP(); if (!t) return; const D = t.dataset;
  if (D.l) { document.documentElement.dataset.lang = D.l; try { localStorage.setItem('reader-data:lang', D.l) } catch (e) { } return render(); }
  if (D.star) { ev.preventDefault(); setNote(D.star, { star: !note(D.star).star }); $$(`[data-star="${CSS.escape(D.star)}"]`).forEach(e => e.setAttribute('aria-pressed', !!note(D.star).star)); return; }
  if (D.pick) { const k = $('#pn').dataset.note, on = note(k).pick === D.pick; setNote(k, { pick: on ? undefined : D.pick }); $$('[data-pick]').forEach(e => e.setAttribute('aria-pressed', !on && e.dataset.pick === D.pick)); return; }
  if (D.only) { const [k, v] = D.only.split(','); go({ f: { [k]: [v] }, q: '', d: null }, 1); return render(); }
  if (D.d !== undefined) { if (ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); const inP = !!t.closest('#panel'); if (!inP) lastFocus = t; go({ d: D.d }, !inP); return panel(); }
  if ('close' in D) return closeP(); if (D.f) return toggle(D.f, D.v); if (D.more) { open.has(D.more) ? open.delete(D.more) : open.add(D.more); return refresh(); }
  if ('clear' in D) { go({ f: {}, q: '' }); $('#q').value = ''; return refresh(); } if (D.view) { go({ v: D.view }); return refresh(); } if (D.sort) { go({ s: D.sort }); $('#sort').value = D.sort; return refresh(); }
  if (D.cell) { const [a, z] = D.cell.split(','); go({ f: { ...S.f, theme: [a], mix: [z] }, v: 'list' }, 1); return refresh(); }
  if ('rail' in D) return document.body.classList.toggle('railopen'); if (D.ex) return exportNotes(D.ex);
});
const closeP = () => { const k = S.d; go({ d: null }); panel(); if (C[S.page]) refresh(); if (k) $(`.rows [data-d="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); };
let qt; document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'q') { clearTimeout(qt); qt = setTimeout(() => { go({ q: t.value.trim() }); refresh(); }, 120); }
  else if (t.id === 'gen') { N.general = t.value; save(); } else if (t.dataset.note) { setNote(t.dataset.note, { text: t.value }); if (t.id === 'pn') { t.rows = Math.min(8, Math.max(3, t.value.split('\n').length)); $('#ps').innerHTML = b(canStore ? U.saved : U.noStore); } }
});
document.addEventListener('focusin', e => { if (e.target.id === 'pn' && e.target.rows < 3) e.target.rows = 3; });
document.addEventListener('change', async e => {
  if (e.target.id === 'sort') { go({ s: e.target.value }); refresh(); }
  if (e.target.id === 'imp') { try { const j = JSON.parse(await e.target.files[0].text()); if (!j || typeof j.items !== 'object' || Array.isArray(j.items)) throw 0; for (const k in j.items) { const a = j.items[k]; if (a && findItem(k)) N.items[k] = { text: String(a.text || ''), star: !!a.star, pick: ['yes', 'maybe', 'no'].includes(a.pick) ? a.pick : undefined, at: String(a.at || '') }; } if (j.general && !N.general.includes(j.general)) N.general = [N.general, String(j.general)].filter(Boolean).join('\n\n'); save(); notes(); toast(U.restored); } catch (x) { toast(U.badFile); } }
});
document.addEventListener('keydown', e => {
  const ty = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if (e.key === 'Escape') { if (S.d) { closeP(); } else document.body.classList.remove('railopen'); }
  if (S.d && !ty && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const i = order.indexOf(S.d) + (e.key === 'ArrowRight' ? 1 : -1); if (order[i]) { go({ d: order[i] }); panel(); } }
  if (e.key === '/' && !ty && !S.d && $('#q')) { e.preventDefault(); $('#q').focus(); }
  if (e.key === 'Tab' && S.d) { const f = $$('#panel button:not([disabled]),#panel a[href],#panel textarea,#panel [tabindex="0"]'); if (e.shiftKey && (document.activeElement === f[0] || document.activeElement.id === 'panel')) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
});
document.addEventListener('pointerover', e => { const t = e.target.closest?.('[data-tip]'), p = $('#tip'); if (p.className === 'toast') return; if (!t) { p.className = ''; return; } p.textContent = t.dataset.tip; p.className = 'on'; const r = t.getBoundingClientRect(); p.style.left = Math.min(innerWidth - p.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px'; p.style.top = r.top - p.offsetHeight - 6 + 'px'; });
addEventListener('popstate', () => { parse(); render(); }); addEventListener('hashchange', () => { parse(); render(); });
const ds = document.documentElement.dataset, [nOurs, nPsych] = ds.parts.split(',').map(Number);
// One small file. If it has not arrived after 6 seconds, ask again and take whichever copy comes first. The address carries a version, so a copy kept by the browser can be used at once.
const load = f => new Promise((ok, no) => { let n = 0, over = false, t; const all = [], end = (g, v) => { if (over) return; over = true; clearTimeout(t); all.forEach(a => a.abort()); g(v); };
  const ask = () => { clearTimeout(t); if (over) return; if (n === 6) return end(no, new Error(`${f}: no answer`)); const k = n++, a = new AbortController(); all.push(a); t = setTimeout(ask, 6000 + 2000 * k);
    fetch(`data/${f}.json?v=${ds.v}${k ? `&r=${k}` : ''}`, { signal: a.signal, cache: 'force-cache' }).then(r => r.ok ? r.text() : Promise.reject(Object.assign(new Error(`${f}: ${r.status}`), { final: 1 }))).then(s => { const v = JSON.parse(s); all.splice(all.indexOf(a), 1); end(ok, v); }).catch(e => { if (over) return; if (e.final) end(no, e); else { clearTimeout(t); t = setTimeout(ask, 800); } }); }; ask(); });
const list = (f, n) => Promise.all(Array.from({ length: n }, (_, i) => load(`parts/${f}-${i}`))).then(a => a.flat());
const put = (c, items) => { c.items = items; c.all = {}; items.forEach(x => { x.key = c.pre + x.id; x.hay = [x.id, x.zh, x.en, ...(x.read || []), ...x.did, ...x.find, x.paper?.title, x.paper?.authors, x.paper?.venue, x.theme && both(L.theme[x.theme]), x.domain && both(L.domain[x.domain])].join(' ').toLowerCase(); }); for (const k in c.facets) { c.all[k] = {}; items.forEach(x => c.facets[k](x).forEach(v => c.all[k][v] = (c.all[k][v] || 0) + 1)); } c.ready = true; };
const fail = c => e => { c.failed = true; console.error(e); render(); };
parse(); render();
const first = Promise.all([list('ours', nOurs), load('meta')]).then(([o, m]) => { META = m; put(C.data, o); render(); });
first.catch(fail(C.data));
(S.page === 'data' ? first.then(() => list('psych201', nPsych)) : list('psych201', nPsych)).then(async p => { await first; put(C.p201, p); if (S.page !== 'data') render(); }).catch(fail(C.p201)); // the page that is open loads first
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
