{
const $ = i => document.getElementById(i), $$ = s => [...document.querySelectorAll(s)];
let timer;
$$('[data-apply]').forEach(a => {
  if (window.API_URL || window.PREVIEW) a.href = 'apply.html';
  else if (window.FORM_URL) { a.href = window.FORM_URL; a.target = '_blank'; a.rel = 'noopener'; }
  else a.addEventListener('click', e => { e.preventDefault(); $('msg').textContent = '신청서를 준비하고 있습니다'; clearTimeout(timer); timer = setTimeout(() => $('msg').textContent = '', 2500); });
});

const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (!still) document.documentElement.classList.add('move');
const upright = matchMedia('(max-aspect-ratio:3/2)');
const clamp = v => Math.min(1, Math.max(0, v));
const part = (p,a,b) => { const t = clamp((p-a)/(b-a)); return t*t*(3-2*t); };           // 구간 진행률 + 부드러운 가감속
const mix = (a,b,t) => a + (b-a)*t;
const prog = el => clamp(-el.getBoundingClientRect().top / (el.offsetHeight - innerHeight)); // 고정 구간 진행률

const steps = $$('.step'), screens = $$('.scr');
let now = -1;
const show = n => { if (n === now) return; now = n; steps.forEach((s,i) => { s.classList.toggle('on', i===n); s.firstElementChild.setAttribute('aria-expanded', i===n); }); screens.forEach((s,i) => s.classList.toggle('on', i===n)); };
show(0);
steps.forEach((s,i) => s.firstElementChild.addEventListener('click', () => {
  if (still) return show(i);
  const h = $('how'); scrollTo({top: h.offsetTop + (h.offsetHeight-innerHeight) * (i+.5)/steps.length, behavior:'smooth'});
}));

const art = $('art'), bloom = () => { art.poster = 'img/spring.jpg'; };                      // 자동 재생이 안 되면 꽃 핀 장면만 보여줌
const run = on => { if (on && art.paused) art.play().catch(e => { if (e.name === 'NotAllowedError') bloom(); }); else if (!on && !art.paused) art.pause(); };
if (still) bloom(); else run(true);

let last = scrollY, queued = false;
const draw = () => {
  queued = false;
  const y = scrollY, m = innerWidth < 800;
  document.querySelector('header').classList.toggle('away', y > 120 && y > last); last = y;
  if (still) return;
  // 1. 사진: 카드 → 전체 화면 → 다시 카드
  const p = prog($('hero')), s = $('shot').style, img = $('shot').querySelector('img'), t = $('t2').style, h = $('head').offsetTop + $('head').offsetHeight;
  if (upright.matches) {
    // 세로 화면: 사진이 화면 폭까지만 커지고, 문구는 사진 아래에 나타남
    const e = part(p,0,.45), sh = $('shot').offsetHeight, end = Math.max(64, (innerHeight - sh - 36 - $('t2').offsetHeight) / 2);
    s.clipPath = ''; img.style.transform = ''; s.setProperty('--d', 0);
    s.transform = `translateY(${mix(h + (m?36:60), end, e)}px) scale(${mix((innerWidth-32)/innerWidth, 1, e)})`; s.borderRadius = mix(32,0,e) + 'px';
    t.top = end + sh + 36 + 'px'; t.opacity = part(p,.22,.5); t.transform = `translateY(${mix(24,0,part(p,.22,.5))}px)`;
  } else {
    const open = part(p,0,.3), shut = part(p,.72,1), top = mix(mix(h+60,0,open), innerHeight*.14, shut), side = mix(mix(24,0,open), innerWidth*.11, shut), bot = mix(0, innerHeight*.14, shut);
    s.transform = s.borderRadius = t.top = '';
    s.clipPath = `inset(${top}px ${side}px ${bot}px round ${mix(mix(40,0,open),56,shut)}px)`;
    const ih = Math.max(innerHeight, innerWidth*.639); // 처음에는 두 사람이 카드 안에 보이도록 사진을 내림
    img.style.transform = `translateY(${mix(Math.max(0, h + 88 - (innerHeight-ih)/2 - ih*.17),0,open)}px)`; s.setProperty('--d', part(p,.32,.5));
    t.opacity = part(p,.4,.55); t.transform = `translateY(${mix(40,0,part(p,.4,.55))}px)`;
  }
  $('head').style.opacity = 1 - part(p,.03,.16); $('head').style.visibility = p > .17 ? 'hidden' : 'visible'; if (run.off !== (p > .17)) { run.off = p > .17; run(!run.off); }
  // 2. 두 단어 사이가 벌어지며 사진이 나타남
  const g = part(prog($('or')),.05,.6);
  $('gap').style.setProperty('--g', g); $('or').querySelector('p').style.opacity = part(prog($('or')),.5,.75);
  // 3. 휴대폰 단계
  show(Math.min(steps.length-1, Math.floor(prog($('how')) * steps.length)));
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
addEventListener('scroll', ask, {passive:true}); addEventListener('resize', ask); draw();
}
