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

let last = scrollY, queued = false;
const draw = () => {
  queued = false;
  const y = scrollY, m = innerWidth < 800;
  document.querySelector('header').classList.toggle('away', y > 120 && y > last); last = y;
  if (still) return;
  // 1. 사진: 카드 → 전체 화면 → 다시 카드
  const p = prog($('hero')), open = part(p,0,.3), shut = part(p,.72,1), s = $('shot').style;
  const top = mix(mix($('head').offsetTop + $('head').offsetHeight + (m?40:76),0,open), innerHeight*.14, shut), side = mix(mix(m?16:24,0,open), innerWidth*(m?.05:.11), shut), bot = mix(0, innerHeight*.14, shut);
  s.clipPath = `inset(${top}px ${side}px ${bot}px round ${mix(mix(m?32:40,0,open),m?36:56,shut)}px)`;
  const img = $('shot').querySelector('img'), tall = innerWidth <= innerHeight*1.5, ih = Math.max(innerHeight, innerWidth*(tall?2:.639)); // 처음에는 두 사람이 카드 안에 보이도록 사진을 내림
  const drop = Math.max(0, $('head').offsetTop + $('head').offsetHeight + (m?60:104) - (innerHeight-ih)/2 - ih*(tall?.47:.17));
  img.style.transform = `translateY(${mix(drop,0,open)}px)`; s.setProperty('--d', part(p,.32,.5));
  $('head').style.opacity = 1 - part(p,.03,.16); $('head').style.visibility = p > .17 ? 'hidden' : 'visible';
  $('t2').style.opacity = part(p,.4,.55); $('t2').style.transform = `translateY(${mix(40,0,part(p,.4,.55))}px)`;
  // 2. 두 단어 사이가 벌어지며 사진이 나타남
  const g = part(prog($('or')),.05,.6);
  $('gap').style.setProperty('--g', g); $('or').querySelector('p').style.opacity = part(prog($('or')),.5,.75);
  // 3. 휴대폰 단계
  show(Math.min(steps.length-1, Math.floor(prog($('how')) * steps.length)));
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
addEventListener('scroll', ask, {passive:true}); addEventListener('resize', ask); draw();
}
