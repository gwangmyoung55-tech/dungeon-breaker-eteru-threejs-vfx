// 시험판에만 있는 파일: 직업 버튼을 누르면 체험 방에서 그 직업의 각성기를 바로 보여 줘요. 저장은 하지 않아요.
writeSave = () => {};
const TRIAL = { old: false, wait: 0 };
{
  const bar = document.createElement('div'); bar.id = 'trial';
  const st = document.createElement('style');
  st.textContent = '#trial{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:8px;background:rgba(6,18,16,.92)}#trial button{font:700 14px Galmuri11,sans-serif;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #4a7a6c;background:#17342e;color:#eafff6;cursor:pointer}#trial button[aria-pressed=true]{background:#ff9a3c;border-color:#ff9a3c;color:#1a0e04}#trial button:focus-visible{outline:2px solid #ffd59a;outline-offset:2px}';
  st.textContent += '#trialOpen{display:none;position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:50;font:700 13px Galmuri11,sans-serif;min-height:36px;padding:0 12px;border-radius:8px;border:1px solid #4a7a6c;background:rgba(23,52,46,.9);color:#eafff6}@media(max-height:500px){#trial.hide{display:none}#trial.hide+#trialOpen{display:block}}';
  document.head.append(st);
  const op = document.createElement('button'); op.type = 'button'; op.id = 'trialOpen'; op.textContent = '직업 고르기'; op.onclick = () => bar.classList.remove('hide');
  const show = (hero, job) => {
    bar.classList.add('hide');   // 휴대폰: 누르면 버튼 줄을 접어 화면을 안 가려요
    audioInit(); OPT_OPEN = false; TALK = null; JC = null; MIR = null; paused = false;
    if (!(scene === 'game' && G && DUNGEON.special === 'dojo' && CH.id === hero && JOB_TRY === job)) {
      useChar(hero); slot().sto = STORY_KEYS.slice(); SAVE.tut = 1; JOB_TRY = job; newGame(JOB_DG.dojo); JOB_TRY = job; refreshMoves(); G.tipQ = []; G.p.x = 300; G.p.y = 390;
    }
    cv.focus(); hasFocus = true; clearInterval(TRIAL.wait);
    TRIAL.wait = setInterval(() => { if (!G || scene !== 'game') return clearInterval(TRIAL.wait); if (G.awk) return; const p = G.p; if (p.z > 0 || !['idle', 'walk', 'move', 'hurt'].includes(p.state)) return; p.inv = 3; p.awk = 100; tryAwk(); clearInterval(TRIAL.wait); }, 350);
  };
  let cur = null; const L = [['풍검사', 'aren', 'wind'], ['광검사', 'aren', 'heavy'], ['영검객', 'mujin', 'shade'], ['광도객', 'mujin', 'frenzy'], ['명궁', 'serin', 'bow'], ['석궁사', 'serin', 'xbow']], bs = [];
  for (const [n, h, j] of L) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { cur = [h, j]; bs.forEach(q => q.setAttribute('aria-pressed', q === b)); show(h, j); }; b.setAttribute('aria-pressed', false); bs.push(b); bar.append(b); }
  const t = document.createElement('button'); t.type = 'button'; const lab = () => { t.textContent = TRIAL.old ? '지금: 예전 효과' : '지금: 새 효과'; }; lab();
  t.onclick = () => { TRIAL.old = !TRIAL.old; lab(); if (cur) show(...cur); }; bar.append(t); document.body.append(bar, op);
}
