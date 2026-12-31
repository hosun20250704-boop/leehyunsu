// 펜 끝에서 시작해 '더 좋은 북구' 밑줄로 이어지는 선
const hero = document.querySelector('.hero');
if (hero) {
const photo = hero.querySelector('.hero-photo');
const under = hero.querySelector('.under');
const path = hero.querySelector('.ink path');
const PEN = { x: 0.100, y: 0.245 }; // 사진 안에서 펜 끝의 위치(비율). 사진을 바꾸면 함께 수정

function drawInk(animate) {
  const h = hero.getBoundingClientRect();
  const p = photo.getBoundingClientRect();
  const u = under.getBoundingClientRect();
  const px = p.left - h.left + p.width * PEN.x;
  const py = p.top - h.top + p.height * PEN.y;
  const left = u.left - h.left + 4;
  const right = u.right - h.left;
  const y = u.bottom - h.top + u.height * 0.05;
  const w = right - left;
  const below = py > y; // 휴대폰: 펜이 글자 아래에 있음
  const wide = below && px > left + 40; // 태블릿: 글자를 피해 오른쪽으로 돌아감
  path.setAttribute('d', wide
    ? `M${px} ${py} C${px + 10} ${py - (py - y) * .35}, ${right + 90} ${y + (py - y) * .4}, ${right} ${y} C${right - w * .35} ${y - 8}, ${left + w * .3} ${y}, ${left} ${y + 12}`
    : below
    ? `M${px} ${py} C${px - 34} ${py - 40}, ${left - 26} ${y + 46}, ${left} ${y + 10} C${left + w * .3} ${y - 6}, ${left + w * .7} ${y - 8}, ${right} ${y - 4}`
    : `M${px} ${py} C${px - 30} ${py + (y - py) * .55}, ${right + (px - right) * .55} ${y - 12}, ${right - w * .06} ${y} C${right - w * .4} ${y + 10}, ${left + w * .3} ${y + 2}, ${left} ${y + 14}`);
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const len = path.getTotalLength();
    path.animate(
      [{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }],
      { duration: 1300, delay: 250, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' });
  }
}
Promise.all([document.fonts.ready, photo.decode().catch(() => {})]).then(() => {
  drawInk(true);
  addEventListener('resize', () => drawInk(false));
});

}

// 상단 메뉴
const top_ = document.querySelector('.top');
addEventListener('scroll', () => top_.classList.toggle('moved', scrollY > (hero ? hero.offsetHeight - 68 : 0)), { passive: true });
const btn = document.querySelector('.menu-btn');
const menu = document.getElementById('menu');
const setMenu = open => {
  menu.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open);
  btn.textContent = open ? '닫기' : '메뉴';
};
btn.onclick = () => setMenu(!menu.classList.contains('open'));
menu.onclick = () => setMenu(false);

// 계좌번호 복사
const toast = document.querySelector('.toast');
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
  try {
    await navigator.clipboard.writeText(b.dataset.copy);
    b.textContent = '복사했습니다';
    b.classList.add('done');
    toast.textContent = `${b.dataset.copy} 계좌번호를 복사했습니다.`;
    setTimeout(() => { b.textContent = '계좌번호 복사'; b.classList.remove('done'); }, 2200);
  } catch {
    toast.textContent = '복사하지 못했습니다. 계좌번호를 길게 눌러 복사해 주세요.';
  }
});

// ---------- 글 목록 (data/posts.js) ----------
const $ = q => document.querySelector(q);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const POSTS = (window.POSTS || []).filter(p => p.date <= today).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
const DONGS = {
  '검단동': '금호워터폴리스가 들어서는 동네. 이현수가 나고 자란 곳입니다.',
  '복현1동': '주민이 직접 가꾼 도시재생으로 전국에서 인정받은 동네입니다.',
  '복현2동': '주민자치위원회가 축제와 나눔을 이끄는 동네입니다.'
};
const WORK = ['5분 발언', '조례', '수상', '현장'];
const day = d => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일`; };
const href = p => p.page ? `p-${p.id}.html` : `post.html?id=${encodeURIComponent(p.id)}`;
const meta = (p, kind = p.type) => {
  const m = el('span', 'meta');
  m.append(el('b', '', kind), ' ', day(p.date));
  return m;
};
const link = (p, cls) => { const a = el('a', cls); a.href = href(p); return a; };

function feed(box, posts) {
  const wrap = el('div', 'feed');
  posts.forEach((p, i) => {
    const a = link(p, i % 5 === 0 ? 'big' : '');
    a.append(meta(p), el('strong', '', p.title), el('p', '', p.summary));
    if (p.images?.[0]) { const im = el('img'); im.src = p.images[0]; im.alt = ''; im.loading = 'lazy'; a.append(im); }
    wrap.append(a);
  });
  box.replaceChildren(posts.length ? wrap : el('p', 'empty', '아직 올린 글이 없습니다. 곧 소식을 전하겠습니다.'));
}
function filters(box, names, onPick) {
  names.forEach((n, i) => {
    const b = el('button', '', n);
    b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => { [...box.children].forEach(c => c.setAttribute('aria-pressed', c === b)); onPick(n); };
    box.append(b);
  });
  onPick(names[0]);
}

// 홈
if ($('[data-feed=home]')) {
  feed($('[data-feed=home]'), [...POSTS.filter(p => WORK.includes(p.type)).slice(0, 2), ...POSTS.filter(p => !WORK.includes(p.type)).slice(0, 3)]
    .sort((a, b) => WORK.includes(b.type) - WORK.includes(a.type)));
  Object.keys(DONGS).forEach(d => {
    const a = el('a'); a.href = 'bukgu.html#' + d;
    const p = POSTS.find(p => p.dong.length === 1 && p.dong[0] === d) || POSTS.find(p => p.dong.includes(d));
    a.append(el('b', '', d), el('span', '', p ? day(p.date) : ''), el('strong', '', p ? p.title : '동네 소식을 준비하고 있습니다'));
    $('[data-dongs]').append(a);
  });
  POSTS.filter(p => p.type === '5분 발언').slice(0, 4).forEach(p => {
    const a = link(p); const t = el('time', '', day(p.date)); t.dateTime = p.date;
    a.append(t, el('strong', '', p.title), el('span', '', p.summary));
    $('[data-list=speech]').append(a);
  });
}
// 의정활동
if ($('[data-list=work]')) {
  const all = POSTS.filter(p => WORK.includes(p.type));
  filters($('[data-filters=work]'), ['전체', ...WORK.filter(t => all.some(p => p.type === t))], t => {
    const log = el('div', 'log');
    all.filter(p => t === '전체' || p.type === t).forEach(p => {
      const a = link(p); const d = el('div');
      d.append(el('strong', '', p.title), el('p', '', p.summary));
      a.append(meta(p), d); log.append(a);
    });
    $('[data-list=work]').replaceChildren(log);
  });
}
// 소식
if ($('[data-feed=news]')) {
  const types = [...new Set(POSTS.map(p => p.type))];
  let list = [], n = 10;
  const draw = () => { feed($('[data-feed=news]'), list.slice(0, n)); $('[data-more]').hidden = list.length <= n; };
  filters($('[data-filters=news]'), ['전체', ...types], t => { list = POSTS.filter(p => t === '전체' || p.type === t); n = 10; draw(); });
  $('[data-more]').onclick = () => { n += 10; draw(); };
}
// 북구는 지금
if ($('[data-dongtabs]')) {
  const tabs = $('[data-dongtabs]'), body = $('[data-dongbody]');
  const names = Object.keys(DONGS);
  const show = d => {
    [...tabs.children].forEach(b => b.setAttribute('aria-pressed', b.textContent === d));
    const mine = POSTS.filter(p => p.dong.includes(d));
    const col = (title, ps, none) => {
      const c = el('div'); c.append(el('h2', '', title));
      ps.forEach(p => {
        const a = link(p, 'item');
        a.append(meta(p, p.status || p.type), el('strong', '', p.title), el('p', '', p.summary)); c.append(a);
      });
      if (!ps.length) c.append(el('p', 'empty', none));
      return c;
    };
    const cols = el('div', 'dong-cols');
    cols.append(col('동네 현안과 소식', mine.filter(p => !WORK.includes(p.type)), '새 소식을 준비하고 있습니다.'),
      col('이현수가 한 일', mine.filter(p => WORK.includes(p.type)), '알리고 싶은 현안이 있으면 제보해 주세요.'));
    const go = el('a', 'btn', d + ' 이야기 보내기'); go.href = 'report.html?dong=' + encodeURIComponent(d);
    body.replaceChildren(el('p', 'dong-intro', DONGS[d]), cols, go);
  };
  names.forEach(d => { const b = el('button', '', d); b.onclick = () => { history.replaceState(null, '', '#' + d); show(d); }; tabs.append(b); });
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); show(names.includes(h) ? h : names[0]); };
  addEventListener('hashchange', fromHash); fromHash();
}
// 글 보기
if ($('[data-post]')) {
  const box = $('[data-post]');
  const i = POSTS.findIndex(p => p.id === (box.dataset.post || new URLSearchParams(location.search).get('id')));
  box.textContent = '';
  if (i < 0) {
    const a = el('a', 'btn', '소식 모두 보기'); a.href = 'news.html';
    box.append(el('h1', '', '글을 찾을 수 없습니다'), a);
  } else {
    const p = POSTS[i];
    document.title = p.title + ' | 이현수 대구 북구의원';
    const canon = $('link[rel=canonical]'); if (canon) canon.href = new URL(href(p), canon.href).href;
    const m = meta(p); if (p.dong.length) m.append(' ' + p.dong.join(', ')); if (p.status) m.append(' (' + p.status + ')');
    box.append(m, el('h1', '', p.title), el('p', 'lead', p.summary));
    (p.images || []).forEach(s => { const im = el('img'); im.onload = () => im.classList.toggle('tall', im.naturalHeight > im.naturalWidth * 1.3); im.src = s; im.alt = p.title; box.append(im); });
    if (p.video?.src) {
      const fig = el('figure', 'film'), v = el('video');
      Object.assign(v, { src: p.video.src, poster: p.video.poster || '', controls: true, playsInline: true, preload: 'none' });
      v.setAttribute('aria-label', p.video.caption || p.title);
      fig.append(v, el('figcaption', '', p.video.caption || '')); box.append(fig);
    }
    const body = el('div', 'body');
    (p.body || '').split(/\n\s*\n/).filter(Boolean).forEach(part => {
      let ul;
      part.split('\n').forEach(line => {
        if (/^- /.test(line)) { if (!ul) { ul = el('ul'); body.append(ul); } ul.append(el('li', '', line.slice(2))); }
        else { ul = null; body.append(el('p', '', line)); }
      });
    });
    box.append(body);
    const ls = el('div', 'links');
    (p.links || []).filter(l => /^https?:\/\//.test(l.url)).forEach(l => { const a = el('a', '', l.label || '원문 보기'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; ls.append(a); });
    box.append(ls);
    const near = el('div', 'near');
    [POSTS[i + 1], POSTS[i - 1]].forEach(q => { if (q) { const a = link(q); a.textContent = q.title; near.append(a); } });
    box.append(near);
  }
}
// 동네 제보: 문자·이메일 앱으로 넘김. 저장하지 않음
const form = $('[data-report]');
if (form) {
  const want = new URLSearchParams(location.search).get('dong');
  form.querySelectorAll('[name=dong]').forEach(r => { if (r.value === want) r.checked = true; });
  form.noValidate = true;
  form.onsubmit = e => {
    e.preventDefault();
    const f = new FormData(form), text = f.get('text').trim();
    $('.err').textContent = text ? '' : '내용을 적어 주세요.';
    if (!text) return form.elements.text.focus();
    const head = `[${f.get('dong')} ${f.get('kind')}]`, place = f.get('place').trim();
    const msg = `${head}\n${place ? '장소: ' + place + '\n' : ''}${text}`;
    location.href = e.submitter?.value === 'mail'
      ? `mailto:boylhs5726@gmail.com?subject=${encodeURIComponent(head + ' 홈페이지 제보')}&body=${encodeURIComponent(msg)}`
      : `sms:01066563329?&body=${encodeURIComponent(msg)}`;
  };
}
// 사진첩
const wall = $('[data-photos]');
if (wall) {
  const all = window.PHOTOS || [];
  const add = list => list.forEach(p => {
    const b = el('button'), im = el('img'); im.src = p.src; im.alt = p.caption; im.loading = 'lazy';
    b.append(im, p.caption);
    b.onclick = () => { const v = $('.viewer'); v.querySelector('img').src = p.src; v.querySelector('img').alt = p.caption; v.querySelector('p').textContent = p.caption; v.showModal(); };
    wall.append(b);
  });
  add(all.slice(0, 9));
  if (all.length > 9) {
    const more = el('button', 'btn', '사진 더 보기');
    more.onclick = () => { more.remove(); add(all.slice(9)); };
    wall.after(more);
  }
}
const viewer = $('.viewer');
viewer.onclick = e => { if (e.target === viewer || e.target.tagName === 'BUTTON') viewer.close(); };
