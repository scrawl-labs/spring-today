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

let last = scrollY, queued = false;
const draw = () => {
  queued = false;
  const y = scrollY;
  document.querySelector('header').classList.toggle('away', y > 120 && y > last); last = y;
  // 첫 화면 버튼이 사라진 뒤부터 마지막 신청 버튼이 보이기 전까지 따라다님
  const main = $('cta').querySelector('.btn').getBoundingClientRect(), how = $('how').getBoundingClientRect();
  $('float').classList.toggle('on', (still ? main.bottom < 0 : prog($('hero')) > .16) && document.querySelector('.end').getBoundingClientRect().top > innerHeight*.6 && !(innerWidth <= 800 && how.top < innerHeight*.5 && how.bottom > innerHeight*.6));
  if (still) return;
  // 1. 사진: 카드 → 전체 화면 → 다시 카드
  const p = prog($('hero')), s = $('shot').style, img = $('shot').querySelector('img'), t = $('t2').style, W = innerWidth, H = innerHeight, head = $('head'), cta = $('cta'), [l,r] = head.children, out = part(p,.02,.16);
  if (upright.matches) {
    // 세로 화면: 사진이 화면 폭까지만 커지고, 문구는 사진 아래에 나타남
    const e = part(p,0,.45), sh = $('shot').offsetHeight, y0 = head.offsetTop + head.offsetHeight + 24, k = Math.min((W-32)/W, (H - y0 - cta.offsetHeight - 16) / sh), end = Math.max(64, (H - sh - 36 - $('t2').offsetHeight) / 2);
    s.clipPath = img.style.transform = l.style.transform = r.style.transform = ''; s.setProperty('--d', 0);
    s.transform = `translateY(${mix(y0,end,e)}px) scale(${mix(k,1,e)})`; s.borderRadius = mix(32,0,e) + 'px';
    cta.style.top = y0 + sh*k + 'px';
    t.top = end + sh + 36 + 'px'; t.opacity = part(p,.22,.5); t.transform = `translateY(${mix(24,0,part(p,.22,.5))}px)`;
  } else {
    // 가로 화면: 제목이 양옆으로 밀려나며 가운데 카드가 화면을 채우고, 끝에서 다시 작아짐
    const open = part(p,0,.3), shut = part(p,.72,1), cw = W*.33, ch = cw*1.24*H/W, cy = 64 + (H-64-cta.offsetHeight-ch)*.5 + ch/2;
    const vert = mix(mix((H-ch)/2,0,open), H*.14, shut), side = mix(mix((W-cw)/2,0,open), W*.11, shut);
    s.borderRadius = t.top = '';
    s.clipPath = `inset(${vert}px ${side}px round ${mix(mix(32,0,open),56,shut)}px)`; s.transform = `translateY(${(cy-H/2)*(1-open)}px)`;
    img.style.transform = `scale(${mix(cw*1.24/W,1,open)})`; s.setProperty('--d', part(p,.32,.5));
    head.style.setProperty('--x', W/2 + cw/2 + W*.03 + 'px'); head.style.setProperty('--y', `calc(${cy}px - .64em)`);
    l.style.transform = `translateX(${-W*.2*out}px)`; r.style.transform = `translateX(${W*.2*out}px)`; cta.style.top = cy + ch/2 + 'px';
    t.opacity = part(p,.4,.55); t.transform = `translateY(${mix(40,0,part(p,.4,.55))}px)`;
  }
  for (const e of [head, cta]) { e.style.opacity = 1 - out; e.style.visibility = out === 1 ? 'hidden' : 'visible'; }
  // 2. 두 단어 사이가 벌어지며 사진이 나타남
  const g = part(prog($('or')),.05,.6);
  $('gap').style.setProperty('--g', g); $('or').querySelector('p').style.opacity = part(prog($('or')),.5,.75);
  // 3. 휴대폰 단계
  show(Math.min(steps.length-1, Math.floor(prog($('how')) * steps.length)));
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
addEventListener('scroll', ask, {passive:true}); addEventListener('resize', ask); draw();
}
