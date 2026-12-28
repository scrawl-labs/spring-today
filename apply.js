{
const $ = i => document.getElementById(i), STEPS = window.STEPS, KEY = 'bom-apply', Y0 = 1985, Y1 = 2004;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const uid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2,'0')).join('');
// 쓰던 내용은 이 기기에 7일 동안만 남기고, 동의 문구가 바뀌었으면 동의부터 다시 받음
let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); if (saved && !(Date.now() - saved.t < 7 * 864e5)) { saved = null; localStorage.removeItem(KEY); } } catch {}
if (saved && saved.v !== window.CONSENT_VERSION) { for (const k in saved.a) if (k.startsWith('[')) delete saved.a[k]; saved.step = 0; }
const S = Object.assign({ id: uid(), at: Date.now(), step: 0, a: {} }, saved), pics = [];
delete S.a['만남'];   // 없앤 질문
const save = () => { S.t = Date.now(); S.v = window.CONSENT_VERSION; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const forget = () => { try { localStorage.removeItem(KEY); } catch {} };
const touch = () => { if (S.sent) { S.id = uid(); S.sent = false; } save(); };   // 보내다 끊긴 뒤 내용을 고치면 새 신청으로 보냄
const set = (k, v) => { S.a[k] = v; touch(); };
const boxes = []; let n = 0;

// 질문 그리기
const field = q => {
  const id = 'q' + n++, k = q.t, group = ['one','many','scale','photo','years','agree'].includes(q.type);
  const err = el('p', { className: 'e', id: id + 'e' }), help = q.help && el('p', { className: 'help', id: id + 'h', textContent: q.help });
  const chip = !q.req && !k.startsWith('[') ? el('span', { className: 'chip', textContent: '선택' }) : null;
  const box = el(group ? 'fieldset' : 'div', { className: 'q' });
  const title = el(group ? 'legend' : 'label', { className: 't' }, (q.show || k) + ' ', chip); if (!group) title.htmlFor = id;
  box.append(title); if (help) box.append(help);
  const desc = c => { c.setAttribute('aria-describedby', [help && help.id, err.id].filter(Boolean).join(' ')); return c; };
  const clear = () => { err.textContent = ''; box.classList.remove('bad'); };
  const pick = (type, o, on, go) => { const i = desc(el('input', { type, name: id, value: o, checked: on })); i.onchange = () => { clear(); go(i); }; return i; };
  const years = (key, label) => { const s = desc(el('select', { ariaLabel: label }, el('option', { value: '', textContent: '선택' }))); for (let y = Y1; y >= Y0; y--) s.append(el('option', { value: y, textContent: y + '년' })); s.value = S.a[key] || ''; s.onchange = () => { clear(); set(key, s.value); }; return s; };

  if (q.type === 'text' || q.type === 'phone' || q.type === 'height') {
    const i = desc(el('input', { id, type: q.type === 'phone' ? 'tel' : 'text', placeholder: q.ph || '', autocomplete: q.type === 'phone' ? 'tel-national' : q.ac || 'off', maxLength: q.max || 100, value: S.a[k] || '' }));
    if (q.type === 'height') { i.inputMode = 'numeric'; i.maxLength = 3; }
    i.oninput = () => { clear(); if (q.type === 'phone') { const d = i.value.replace(/\D/g,'').slice(0,11); if (i.selectionStart === i.value.length) i.value = d.length > 7 ? d.slice(0,3)+'-'+d.slice(3,-4)+'-'+d.slice(-4) : d.length > 3 ? d.slice(0,3)+'-'+d.slice(3) : d; } set(k, i.value); };
    box.append(q.type === 'height' ? el('div', { className: 'unit' }, i, el('span', { textContent: 'cm' })) : i);
  } else if (q.type === 'long') {
    const i = desc(el('textarea', { id, maxLength: 1000, value: S.a[k] || '' })); i.oninput = () => { clear(); set(k, i.value); }; box.append(i);
  } else if (q.type === 'year') { const s = years(k, k); s.id = id; s.ariaLabel = null; box.append(s);
  } else if (q.type === 'years') { box.append(el('div', { className: 'two' }, years(q.keys[0], '부터'), el('span', { textContent: '~' }), years(q.keys[1], '까지')));
  } else if (q.type === 'agree') {
    if (q.terms) box.append(el('dl', { className: 'terms' }, ...q.terms.flatMap(([a, b]) => [a ? el('dt', { textContent: a }) : null, el('dd', { textContent: b })]).filter(Boolean)));
    const v = q.label || '동의해요'; box.append(el('label', { className: 'agree' }, pick('checkbox', v, !!S.a[k], i => set(k, i.checked ? v : '')), v));
  } else if (q.type === 'one') { box.append(el('div', { className: 'opts' }, ...q.opt.map(o => el('label', {}, pick('radio', o, S.a[k] === o, () => set(k, o)), o))));
  } else if (q.type === 'many') {
    if (S.a[k]) S.a[k] = S.a[k].filter(v => q.opt.includes(v));   // 예전에 쓰던 신청서에 남은, 없어진 보기 빼기
    const all = q.opt.map(o => pick('checkbox', o, (S.a[k] || []).includes(o), i => {
      if (i.checked && q.none) all.forEach(x => { if (x !== i && (i.value === q.none || x.value === q.none)) x.checked = false; });
      if (all.filter(x => x.checked).length > q.most) { i.checked = false; err.textContent = q.most + '개까지만 고를 수 있어요.'; }
      set(k, all.filter(x => x.checked).map(x => x.value));
    }));
    box.append(el('div', { className: 'opts' }, ...all.map(i => el('label', {}, i, i.value))));
  } else if (q.type === 'scale') {
    box.append(el('div', { className: 'scale' }, ...[1,2,3,4,5].map(v => { const i = pick('radio', v, S.a[k] === v, () => set(k, v)); if (v === 1 || v === 5) i.ariaLabel = v + ', ' + q.ends[v === 1 ? 0 : 1]; return el('label', {}, el('b', { textContent: v }), i); })),
      el('div', { className: 'ends' }, ...q.ends.map(t => el('span', { textContent: t }))));
  } else if (q.type === 'photo') {
    const i = desc(el('input', { type: 'file', accept: 'image/*', multiple: true })), list = el('ul', { className: 'pics' }), note = el('small'), drop = el('label', { className: 'drop' }, '사진 고르기', note, i);
    const draw = () => { note.textContent = `${pics.length}/2장`; i.disabled = pics.length > 1; drop.classList.toggle('full', i.disabled);
      list.replaceChildren(...pics.map((p, x) => el('li', {}, el('img', { src: p, alt: `고른 사진 ${x+1}` }), el('button', { type: 'button', textContent: '×', ariaLabel: `사진 ${x+1} 빼기`, onclick: () => { pics.splice(x,1); touch(); draw(); i.focus(); } })))); };
    const add = async files => { clear(); for (const f of files) { if (pics.length > 1) { err.textContent = '사진은 2장까지 올릴 수 있어요.'; break; } note.textContent = '사진을 준비하고 있어요'; try { const p = await shrink(f); if (pics.length < 2) { pics.push(p); touch(); } } catch { err.textContent = '이 파일은 열 수 없어요. JPG나 PNG 사진으로 다시 골라주세요.'; } } draw(); };
    i.onchange = async () => { const f = [...i.files]; i.value = ''; await add(f); };
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); add([...e.dataTransfer.files]); };
    draw(); box.append(drop, list);
  }
  box.append(err);
  const check = () => {
    const v = S.a[k], text = typeof v === 'string' ? v.trim() : v; let m = '';
    if (q.type === 'photo') m = pics.length ? '' : '사진을 1장 이상 올려주세요.';
    else if (q.type === 'years') { const [a, b] = q.keys.map(x => +S.a[x]); m = !a || !b ? '두 칸을 모두 골라주세요.' : a > b ? '앞 칸이 더 이른 해가 되도록 골라주세요.' : ''; }
    else if (q.req && (!text || !String(text).length)) m = q.type === 'agree' ? '확인하고 체크해주세요.' : ['one','many','scale','year'].includes(q.type) ? '하나를 골라주세요.' : '내용을 적어주세요.';
    else if (q.type === 'one' && q.req && !q.opt.includes(v)) m = '하나를 골라주세요.';   // 저장해둔 답이 지금 보기에 없을 때
    else if (q.type === 'phone' && !/^01\d-\d{3,4}-\d{4}$/.test(text)) m = '번호를 다시 확인해주세요. 예: 010-1234-5678';
    else if (q.type === 'height' && !(+text >= 130 && +text <= 220)) m = '숫자로 적어주세요. 예: 172';
    err.textContent = m; box.classList.toggle('bad', !!m); return !m;
  };
  boxes.push({ box, check }); return { box, check };
};

// 사진은 핵심이라 긴 쪽 2560px까지 선명하게 받음. 촬영 위치 같은 정보를 없애려고 JPG로 다시 그림
const shrink = async file => {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode();
    for (const [max, q] of [[2560, .92], [2560, .85], [2048, .85], [1600, .85]]) {   // 접수 서버가 받는 크기(약 3MB)를 넘을 때만 한 단계씩 낮춤
      const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = el('canvas', { width: Math.round(img.naturalWidth*r), height: Math.round(img.naturalHeight*r) }), x = c.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); const d = c.toDataURL('image/jpeg', q); c.width = c.height = 0;
      if (!d.startsWith('data:image/jpeg')) throw 0; if (d.length < 3900000 || max === 1600) return d;
    }
  } finally { URL.revokeObjectURL(url); }
};

// 단계가 넘어갈수록 달이 차서 마지막에 보름달이 됨
const moons = at => STEPS.map((_, j) => { const n = STEPS.length, k = j + 1, x = 11 * Math.abs(1 - 2*k/n);
  return `<svg viewBox="0 0 24 24"${j === at ? ' class="now"' : ''} aria-hidden="true"><circle cx="12" cy="12" r="11"/>${j > at ? '' : `<path d="${k === n ? 'M12 1a11 11 0 1 1 0 22a11 11 0 1 1 0-22Z' : `M12 1A11 11 0 0 1 12 23A${x.toFixed(2)} 11 0 0 ${2*k < n ? 0 : 1} 12 1Z`}"/>`}</svg>`; }).join('');
const pages = STEPS.map((s, i) => {
  const h = el('h2', { textContent: s.title, tabIndex: -1 }), fs = s.items.map(field);
  const sec = el('section', { hidden: true }, el('div', { className: 'step-h' }, el('div', { className: 'count', innerHTML: `<span>${i+1} / ${STEPS.length}</span>` + moons(i) }), h, s.desc ? el('p', { textContent: s.desc }) : null), ...fs.map(f => f.box));
  $('steps').append(sec); return { sec, h, fs };
});
const show = (i, focus) => {
  S.step = i; save(); pages.forEach((p, x) => p.sec.hidden = x !== i); $('intro').hidden = i > 0; $('prev').hidden = !i;
  $('next').textContent = i === STEPS.length-1 ? '제출하기' : '다음';
  for (let n = 0; n <= i; n++) count('s' + (n + 1));   // 이어 쓰는 분도 앞 단계부터 셈
  if (i === STEPS.length-1 && window.API_URL && !show.woke) { show.woke = true; fetch(window.API_URL, { mode: 'no-cors' }).catch(() => {}); }   // 잠든 접수 서버를 미리 깨움. 쓴 내용은 보내지 않음
  if (focus) { scrollTo({ top: 0, behavior: 'instant' }); pages[i].h.focus({ preventScroll: true }); }
};
const push = i => { try { history.pushState({ i }, ''); } catch {} };
const valid = i => { const bad = pages[i].fs.filter(f => !f.check()); if (bad[0]) { const t = bad[0].box.querySelector('input,select,textarea'); bad[0].box.scrollIntoView({ block: 'center', behavior: 'smooth' }); t.focus({ preventScroll: true }); } return !bad.length; };
let sending = false, finished = false;
addEventListener('popstate', e => { if (finished || sending) return; if ($('ask').open) $('ask').close(); show(Math.min(e.state?.i ?? 0, STEPS.length-1), true); });
$('prev').onclick = () => { push(S.step-1); show(S.step-1, true); };
$('form').onsubmit = e => { e.preventDefault(); if (!valid(S.step)) return;
  if (S.step < STEPS.length-1) { push(S.step+1); return show(S.step+1, true); }
  const miss = pages.findIndex(p => p.fs.some(f => !f.check())); if (miss >= 0) { show(miss, true); return void valid(miss); }
  $('err').textContent = ''; $('ask').showModal(); };
$('no').onclick = () => $('ask').close();
$('ask').oncancel = e => { if (sending) e.preventDefault(); };
const finish = (fake, key) => { finished = true; const early = fake || /^[0-9a-f]{32}$/.test(key || ''); $('early').hidden = !early; $('home').hidden = early; if (key) $('verify').href = 'verify.html#' + key; forget(); $('ask').close(); $('form').hidden = true; $('done').hidden = false; $('fake').hidden = !fake; scrollTo({ top: 0, behavior: 'instant' }); $('done').firstElementChild.focus(); };
$('yes').onclick = async () => {
  if (sending) return; if (!window.API_URL) return finish(true);
  S.sent = true; save(); sending = true; $('yes').disabled = $('no').disabled = true; $('yes').textContent = '보내는 중'; $('err').textContent = ''; $('ask').classList.add('busy'); $('askt').textContent = '신청서를 보내고 있어요'; $('wait').hidden = false; $('wait').innerHTML = `<div class="count">${moons(STEPS.length-1)}</div><p>사진까지 저장하느라 10초쯤 걸릴 수 있어요. 이 화면을 그대로 두고 기다려주세요.</p>`;
  try {
    const r = await fetch(window.API_URL, { method: 'POST', signal: AbortSignal.timeout(90000), body: JSON.stringify({ id: S.id, sec: Math.round((Date.now()-S.at)/1000), site: $('form').website.value, consent: window.CONSENT_VERSION, answers: S.a, photos: pics.map(p => p.split(',')[1]) }) });
    const d = await r.json(); if (!d.ok) throw new Error(d.message || ''); finish(false, d.key);
  } catch (e) { $('err').textContent = e.message && /[가-힣]/.test(e.message) ? e.message : '전송이 끝나지 않았어요. 인터넷 연결을 확인하고 다시 눌러주세요. 쓴 내용은 그대로 있어요.'; }
  finally { sending = false; $('ask').classList.remove('busy'); $('askt').textContent = '신청서를 제출할까요?'; $('wait').hidden = true; $('yes').disabled = $('no').disabled = false; $('yes').textContent = '제출'; }
};
S.step = Math.min(S.step, STEPS.length-1); try { history.replaceState({ i: S.step }, ''); } catch {} show(S.step);
if (saved && Object.keys(saved.a).length) $('kept').hidden = false;
$('fresh').onclick = () => { if ($('sure').hidden) { $('sure').hidden = false; $('fresh').textContent = '네, 지울게요'; return; } finished = true; forget(); location.reload(); };
}
