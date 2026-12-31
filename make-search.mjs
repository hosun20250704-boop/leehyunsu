// 검색 로봇과 AI가 읽을 수 있게 글을 HTML로 적어 두는 도구
// 사용: node make-search.mjs "홈페이지 폴더"   글을 추가하거나 고칠 때마다 다시 실행한다. 여러 번 실행해도 된다.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dir = path.resolve(process.argv[2] || '.');
const SITE = 'https://xn--2e0bz81a0nd1ygu6u.com/';
const at = f => path.join(dir, f);
const read = f => fs.readFileSync(at(f), 'utf8').replace(/^\uFEFF/, '');
const save = (f, t) => fs.writeFileSync(at(f), t, 'utf8');
for (const f of ['index.html', 'post.html', 'script.js', 'data/posts.js'])
  if (!fs.existsSync(at(f))) { console.error('홈페이지 폴더가 아닙니다: ' + f + ' 없음'); process.exit(1); }

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const day = d => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일`; };
const file = p => `p-${p.id}.html`;
const abs = u => new URL(u, SITE).href;

// 1. 글 읽기
const src = read('data/posts.js');
const box = { window: {} };
vm.runInNewContext(src, box);
const all = box.window.POSTS;
if (!Array.isArray(all) || !all.length) { console.error('글을 읽지 못했습니다.'); process.exit(1); }
for (const p of all) if (!/^[\w-]+$/.test(p.id) || !/^\d{4}-\d\d-\d\d$/.test(p.date) || !p.title) { console.error('id, 날짜, 제목을 확인하세요:', p.id, p.title); process.exit(1); }
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const posts = all.filter(p => p.date <= today).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

// 2. 글 데이터에 page 표시: 표시가 있는 글만 새 주소로 연결된다
for (const p of all) { if (posts.includes(p)) p.page = true; else delete p.page; }
const a = src.indexOf('['), b = src.lastIndexOf(']') + 1;
save('data/posts.js', src.slice(0, a) + JSON.stringify(all, null, 2) + src.slice(b));

// 3. 공통 조각
const person = {
  '@type': 'Person', '@id': SITE + '#person', name: '이현수', alternateName: ['동네청년 이현수', '이현수 의원', '이현수 북구의원'],
  jobTitle: '대구광역시 북구의회 의원, 행정문화위원장',
  description: '대구광역시 북구의회 의원(라선거구: 복현1동, 복현2동, 검단동). 제10대 전반기 행정문화위원장.',
  url: SITE, image: SITE + 'images/og.jpg',
  affiliation: { '@type': 'Organization', name: '국민의힘' },
  worksFor: { '@type': 'GovernmentOrganization', name: '대구광역시 북구의회', url: 'https://www.bukgucouncil.daegu.kr/' },
  sameAs: ['https://www.bukgucouncil.daegu.kr/member/09090/main.do', 'https://www.facebook.com/hyunsu.lee.754', 'https://www.instagram.com/hyunsu.l', 'https://youtube.com/channel/UCwEdXleAXv9o59PH_SJmUKA']
};
const ld = g => `<!--ld--><script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': g })}</script><!--/ld-->`;
const setLd = (h, g) => h.replace(/<!--ld-->[\s\S]*?<!--\/ld-->\n?/, '').replace('</head>', () => ld(g) + '\n</head>');
const setTag = (h, re, tag) => { const c = h.replace(re, () => tag); return c !== h || re.test(h) ? c : h.replace('</head>', () => tag + '\n</head>'); };
const head = (h, { title, desc, url, image, type }) => {
  h = setTag(h, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = setTag(h, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}">`);
  h = setTag(h, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}">`);
  h = setTag(h, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}">`);
  h = setTag(h, /<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(image || SITE + 'images/og.jpg')}">`);
  h = setTag(h, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}">`);
  if (type) h = setTag(h, /<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${type}">`);
  h = setTag(h, /<meta property="og:site_name"[^>]*>/, '<meta property="og:site_name" content="동네청년 이현수">');
  h = setTag(h, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}">`);
  return setTag(h, /<link rel="alternate" type="application\/rss\+xml"[^>]*>/, `<link rel="alternate" type="application/rss+xml" title="이현수 소식" href="${SITE}rss.xml">`);
};
const meta = p => `<span class="meta"><b>${esc(p.type)}</b> ${day(p.date)}</span>`;
const feed = ps => `<div class="feed">${ps.map((p, i) => `<a${i % 5 ? '' : ' class="big"'} href="${file(p)}">${meta(p)}<strong>${esc(p.title)}</strong><p>${esc(p.summary)}</p>${p.images?.[0] ? `<img src="${esc(p.images[0])}" alt="" loading="lazy">` : ''}</a>`).join('')}</div>`;
const fill = (h, attr, html) => {
  h = h.replace(new RegExp(`<!--s:${attr}-->[\\s\\S]*?<!--/s-->`), '');
  const re = new RegExp(`(<(\\w+)[^>]*\\bdata-${attr}[^>]*>)(</\\2>)`);
  if (!re.test(h)) { console.error('자리를 찾지 못했습니다: data-' + attr); process.exit(1); }
  return h.replace(re, (_, o, t, c) => `${o}<!--s:${attr}-->${html}<!--/s-->${c}`);
};
const bodyHtml = t => (t || '').split(/\n\s*\n/).filter(Boolean).map(part => {
  let out = '', ul = false;
  for (const l of part.split('\n')) {
    if (/^- /.test(l)) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${esc(l.slice(2))}</li>`; }
    else { if (ul) { out += '</ul>'; ul = false; } out += `<p>${esc(l)}</p>`; }
  }
  return out + (ul ? '</ul>' : '');
}).join('');

// 4. 글마다 HTML 한 장
const tpl = read('post.html');
if (!/<article[^>]*data-post(="[^"]*")?[^>]*><\/article>/.test(tpl)) { console.error('post.html의 글 자리가 비어 있지 않습니다.'); process.exit(1); }
for (const f of fs.readdirSync(dir)) if (/^p-[\w-]+\.html$/.test(f) && !posts.some(p => file(p) === f)) fs.unlinkSync(at(f));
posts.forEach((p, i) => {
  const imgs = (p.images || []).map(s => `<img src="${esc(s)}" alt="${esc(p.title)}">`).join('');
  const film = p.video?.src ? `<figure class="film"><video src="${esc(p.video.src)}" poster="${esc(p.video.poster || '')}" controls playsinline preload="none"></video><figcaption>${esc(p.video.caption || '')}</figcaption></figure>` : '';
  const links = (p.links || []).filter(l => /^https?:\/\//.test(l.url)).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || '원문 보기')}</a>`).join('');
  const near = [posts[i + 1], posts[i - 1]].filter(Boolean).map(q => `<a href="${file(q)}">${esc(q.title)}</a>`).join('');
  const more = `${p.dong?.length ? ' ' + esc(p.dong.join(', ')) : ''}${p.status ? ` (${esc(p.status)})` : ''}`;
  const art = `<span class="meta"><b>${esc(p.type)}</b> ${day(p.date)}${more}</span><h1>${esc(p.title)}</h1><p class="lead">${esc(p.summary)}</p>${imgs}${film}<div class="body">${bodyHtml(p.body)}</div><div class="links">${links}</div><div class="near">${near}</div>`;
  const url = SITE + file(p), image = p.images?.[0] ? abs(p.images[0]) : undefined;
  let h = tpl.replace(/(<article[^>]*)data-post(?:="[^"]*")?([^>]*>)(<\/article>)/, (_, o, r, c) => `${o}data-post="${p.id}"${r}${art}${c}`);
  h = head(h, { title: `${p.title} | 이현수 대구 북구의원`, desc: p.summary, url, image, type: 'article' });
  h = setLd(h, [{ '@type': 'Article', headline: p.title, description: p.summary, datePublished: p.date, inLanguage: 'ko', mainEntityOfPage: url, ...(image ? { image: p.images.map(abs) } : {}), author: { '@id': SITE + '#person' }, publisher: { '@id': SITE + '#person' }, about: ['대구 북구', ...(p.dong || [])] }, person]);
  save(file(p), h);
});

// 5. 목록 페이지에도 글을 적어 둔다 (화면에서는 script.js가 같은 자리에 다시 그린다)
const WORK = ['5분 발언', '조례', '수상', '현장'];
const isWork = p => WORK.includes(p.type);
const page = (f, o, fn = h => h, g) => { if (!fs.existsSync(at(f))) return; let h = fn(read(f)); h = head(h, { ...o, url: SITE + (f === 'index.html' ? '' : f) }); if (g) h = setLd(h, g); save(f, h); };
page('index.html', { title: '이현수 대구 북구의회 의원 | 동네청년 이현수', desc: '대구 북구의회 이현수 의원(복현1동, 복현2동, 검단동) 공식 홈페이지. 의정활동과 동네 소식을 보고 불편한 곳을 알려 주세요.' },
  h => fill(h, 'feed="home"', feed([...posts.filter(isWork).slice(0, 2), ...posts.filter(p => !isWork(p)).slice(0, 3)])),
  [{ '@type': 'WebSite', '@id': SITE + '#site', url: SITE, name: '동네청년 이현수', alternateName: ['이현수 의원 홈페이지', '북구이현수.com'], inLanguage: 'ko', publisher: { '@id': SITE + '#person' } }, person]);
page('about.html', { title: '이현수 의원 소개와 약력 | 대구 북구의회', desc: '대구 북구의회 이현수 의원의 인사말과 약력. 검단동에서 나고 자라 2022년부터 북구의회에서 일하고 있습니다.' }, undefined,
  [{ '@type': 'ProfilePage', url: SITE + 'about.html', mainEntity: { '@id': SITE + '#person' } }, person]);
page('news.html', { title: '대구 북구 소식 | 이현수 북구의원', desc: '이현수 의원의 활동과 검단동, 복현1동, 복현2동 소식을 날짜순으로 모았습니다.' }, h => fill(h, 'feed="news"', feed(posts)));
page('work.html', { title: '의정활동: 5분 발언, 조례, 수상 | 이현수 북구의원', desc: '대구 북구의회 이현수 의원의 5분 자유발언, 조례, 수상, 현장 활동 기록입니다.' },
  h => fill(h, 'list="work"', `<div class="log">${posts.filter(isWork).map(p => `<a href="${file(p)}">${meta(p)}<div><strong>${esc(p.title)}</strong><p>${esc(p.summary)}</p></div></a>`).join('')}</div>`));
page('bukgu.html', { title: '검단동, 복현1동, 복현2동 현안 | 북구는 지금', desc: '대구 북구 검단동, 복현1동, 복현2동의 현안과 소식을 이현수 의원이 모았습니다.' },
  h => fill(h, 'dongbody', ['검단동', '복현1동', '복현2동'].map(d => `<h2>${d}</h2>${posts.filter(p => p.dong?.includes(d)).map(p => `<a class="item" href="${file(p)}">${meta(p)}<strong>${esc(p.title)}</strong><p>${esc(p.summary)}</p></a>`).join('')}`).join('')));

// 6. 사이트맵과 RSS
const fixed = ['', 'about.html', 'work.html', 'bukgu.html', 'news.html', 'report.html', 'support.html'];
const listed = new Set(['', 'work.html', 'bukgu.html', 'news.html']);
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${fixed.map(f => `<url><loc>${SITE}${f}</loc>${listed.has(f) ? `<lastmod>${posts[0].date}</lastmod>` : ''}</url>`).join('\n')}\n${posts.map(p => `<url><loc>${SITE}${file(p)}</loc><lastmod>${p.date}</lastmod></url>`).join('\n')}\n</urlset>\n`);
const rfc = d => new Date(d + 'T00:00:00+09:00').toUTCString();
save('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>동네청년 이현수 소식</title><link>${SITE}</link><description>대구 북구의회 이현수 의원의 의정활동과 동네 소식</description><language>ko</language>\n${posts.map(p => `<item><title>${esc(p.title)}</title><link>${SITE}${file(p)}</link><guid>${SITE}${file(p)}</guid><pubDate>${rfc(p.date)}</pubDate><description>${esc(p.summary + '\n\n' + (p.body || ''))}</description></item>`).join('\n')}\n</channel></rss>\n`);

// 7. script.js가 새 글 주소를 쓰게 한다 (한 번만 바뀐다)
let s = read('script.js');
const swap = (from, to, name) => { if (s.includes(to)) return; if (!s.includes(from)) { console.error('script.js에서 찾지 못했습니다: ' + name + '. 직접 고쳐야 합니다.\n' + from + '\n→ ' + to); process.exitCode = 2; return; } s = s.replace(from, () => to); };
swap("const href = p => `post.html?id=${encodeURIComponent(p.id)}`;", "const href = p => p.page ? `p-${p.id}.html` : `post.html?id=${encodeURIComponent(p.id)}`;", '글 주소');
swap("p.id === new URLSearchParams(location.search).get('id'));", "p.id === (box.dataset.post || new URLSearchParams(location.search).get('id')));\n  box.textContent = '';", '글 찾기');
swap("document.title = p.title + ' | 동네청년 이현수';", "document.title = p.title + ' | 이현수 대구 북구의원';", '글 제목');
save('script.js', s);
console.log(`글 ${posts.length}건의 HTML, sitemap.xml, rss.xml을 만들었습니다.`);
