// ---------- Modo 🎈 Globos Numéricos ----------
// Script clásico (sin type="module"): comparte el scope léxico global con el
// <script> inline de index.html, así que usa directamente sb, supabaseReady,
// normalizeName, randInt, showScreen, studentName ya definidos ahí. Todo lo
// demás va dentro de este IIFE para no ensuciar el scope global; el único
// símbolo público es window.Balloons.
//
// Diseño pensado para niños de ~4-6 años: los globos NO suben ni se
// "escapan" — se quedan quietos (solo un vaivén decorativo) para que el
// niño piense con calma. Pensar bajo presión de tiempo no ayuda a aprender
// a esta edad; lo que sí ayuda (y por eso está aquí) es retroalimentación
// inmediata, repetición espaciada, mezcla de operaciones y dificultad que
// se adapta sin volverse una carrera contra el reloj.
(function(){

  const TOTAL_QUESTIONS = 8; // ronda corta y predecible: cabe en la atención de un niño chiquito
  const BALL_COUNT_MIN = 2;
  const BALL_COUNT_MAX = 5;

  const S = {
    question: null, score: 0, correctCount: 0, qIndex: 0,
    streakCorrect: 0, streakWrong: 0, ballCount: 3,
    pendingRepeats: [], repeatScheduledForCurrent: false, lastOp: null,
    fieldEl: null, roundActive: false, answering: false,
  };

  // ---------- Cola de repetición espaciada ----------
  // Principio de repetición espaciada: cuando el niño falla una pregunta, no
  // se repite de inmediato (memorización mecánica de una sola vez), sino que
  // vuelve a aparecer 2-4 preguntas después, dando tiempo a que el cerebro
  // procese otras preguntas intermedias y consolide mejor el recuerdo.
  function scheduleRepeat(question){
    S.pendingRepeats.push({ question, dueIn: randInt(2,4) });
  }
  function nextFromRepeatQueue(){
    S.pendingRepeats.forEach(r => r.dueIn--);
    const idx = S.pendingRepeats.findIndex(r => r.dueIn <= 0);
    if(idx === -1) return null;
    return S.pendingRepeats.splice(idx,1)[0].question;
  }

  // ---------- Dificultad adaptativa (zona de desarrollo próximo) ----------
  // Los números siempre están entre 1 y 9: lo que se adapta es solo cuántos
  // globos (distractores) aparecen. Tres aciertos seguidos → un globo más
  // (más opciones entre las que elegir); dos fallos seguidos → un globo
  // menos. Así el reto se mantiene justo por encima de lo que el niño ya
  // domina, sin exigirle reaccionar rápido.
  function onCorrectAnswer(){
    S.streakCorrect++; S.streakWrong = 0;
    if(S.streakCorrect % 3 === 0){ S.ballCount = Math.min(BALL_COUNT_MAX, S.ballCount+1); }
  }
  function onMissedOrWrong(){
    S.streakWrong++; S.streakCorrect = 0;
    if(S.streakWrong >= 2){ S.ballCount = Math.max(BALL_COUNT_MIN, S.ballCount-1); S.streakWrong = 0; }
  }

  // ---------- Generación interleaved ----------
  // Interleaving: mezclar suma, resta y tablas en vez de practicarlas en
  // bloques separados mejora la retención a largo plazo. Globos es
  // específicamente para estas tres operaciones (1-9); mayor/menor se queda
  // en el modo clásico.
  const OPS_POOL = ['add','sub','tables'];
  function pickInterleavedOp(){
    const pool = OPS_POOL.filter(o => o !== S.lastOp);
    const op = pool[randInt(0, pool.length-1)];
    S.lastOp = op;
    return op;
  }
  function generateBalloonQuestion(){
    const op = pickInterleavedOp();
    let a,b,answer,label,expr;
    if(op==='add'){
      a=randInt(1,9); b=randInt(1,9); answer=a+b; label='SUMA'; expr=a+' + '+b;
    } else if(op==='sub'){
      a=randInt(1,9); b=randInt(1,a); answer=a-b; label='RESTA'; expr=a+' − '+b;
    } else {
      a=randInt(1,9); b=randInt(1,9); answer=a*b; label='TABLA'; expr=a+' × '+b;
    }
    // Distractores: misma lógica probada que el modo clásico (generateQuestion
    // en index.html) — refleja los valores negativos en vez de descartarlos,
    // así siempre hay suficientes candidatos y nunca queda en bucle infinito.
    const opts = new Set([answer]);
    while(opts.size < S.ballCount){
      let delta = randInt(-5,5);
      let fake = answer + delta;
      if(fake<0) fake = answer + Math.abs(delta) + 1;
      if(fake!==answer) opts.add(fake);
    }
    const options = Array.from(opts).sort(()=>Math.random()-0.5);
    return { label, expr, answer, op, options };
  }
  function nextQuestion(){
    return nextFromRepeatQueue() || generateBalloonQuestion();
  }

  // ---------- Progreso de la ronda ----------
  function updateProgress(){
    document.getElementById('balloonQIndex').textContent = S.qIndex+1;
    const pct = (S.qIndex / TOTAL_QUESTIONS) * 100;
    document.getElementById('balloonTrackFill').style.width = pct+'%';
    document.getElementById('balloonTrackRocket').style.left = pct+'%';
  }

  // ---------- Globos estáticos ----------
  function spawnQuestionBalloons(question){
    S.question = question;
    S.repeatScheduledForCurrent = false;
    document.getElementById('balloonOpLabel').textContent = question.label;
    document.getElementById('balloonExprLabel').textContent = question.expr + ' = ?';
    document.getElementById('balloonFeedback').textContent = '';
    S.fieldEl.textContent = '';
    question.options.forEach((val, i) => {
      const el = document.createElement('div');
      el.className = 'balloon c' + (i % 5 + 1);
      el.textContent = String(val); // nunca innerHTML
      el.style.animationDelay = (Math.random()*1.5).toFixed(2) + 's'; // vaivén desincronizado, puramente decorativo
      el.onclick = () => handleBalloonClick(val === question.answer, el);
      S.fieldEl.appendChild(el);
    });
  }

  // ---------- Feedback, explosión y sonido ----------
  function handleBalloonClick(isCorrect, el){
    if(!S.roundActive || S.answering) return;
    if(isCorrect){
      S.answering = true;
      playPopSound();
      el.classList.add('pop');
      onCorrectAnswer();
      S.score += 10;
      S.correctCount++;
      document.getElementById('balloonScoreLabel').textContent = S.score;
      document.getElementById('comboLabel').textContent = S.streakCorrect;
      showFeedback(pick(['¡Genial! 🎈','¡Correcto! 🎉','¡Sigue así! ✨']), 'var(--teal)');
      // Retroalimentación (sonido+texto+animación) ya ocurrió en este mismo
      // tick del click; esta pausa solo deja ver la explosión antes de
      // avanzar, no es una pantalla de carga.
      setTimeout(advanceQuestion, 700);
    } else {
      playMissSound();
      onMissedOrWrong();
      document.getElementById('comboLabel').textContent = S.streakCorrect;
      el.classList.add('shake');
      el.addEventListener('animationend', () => el.classList.remove('shake'), { once:true });
      // Nunca "incorrecto" en rojo agresivo: mensaje breve y amable, y el
      // niño puede seguir intentando con los globos restantes.
      showFeedback(pick(['¡Casi! Prueba con otro globo 💪','Ese no era, ¡tú puedes! 🌱']), 'var(--yellow)');
      if(!S.repeatScheduledForCurrent){
        scheduleRepeat(S.question);
        S.repeatScheduledForCurrent = true;
      }
    }
  }

  function showFeedback(text, color){
    const fb = document.getElementById('balloonFeedback');
    fb.textContent = text; // nunca innerHTML
    fb.style.color = color;
  }
  function pick(arr){ return arr[randInt(0, arr.length-1)]; }

  function advanceQuestion(){
    if(!S.roundActive) return; // el niño pudo haber salido con "Cambiar juego" durante la pausa post-explosión
    S.answering = false;
    S.qIndex++;
    if(S.qIndex >= TOTAL_QUESTIONS){ endRound(); return; }
    updateProgress();
    spawnQuestionBalloons(nextQuestion());
  }

  // ---------- Sonido sintetizado (Web Audio API, sin archivos externos) ----------
  let audioCtx = null;
  function getAudioCtx(){
    if(!audioCtx){
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if(Ctx) audioCtx = new Ctx();
    }
    return audioCtx;
  }
  function playTone({startFreq, endFreq, duration, type, gain}){
    const ctx = getAudioCtx();
    if(!ctx) return;
    if(ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq,1), ctx.currentTime + duration);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }
  function playPopSound(){ playTone({startFreq:700, endFreq:180, duration:0.18, type:'triangle', gain:0.18}); }
  function playMissSound(){ playTone({startFreq:220, endFreq:140, duration:0.35, type:'sine', gain:0.08}); }

  // ---------- Ciclo de vida de la ronda ----------
  function startRound(){
    Object.assign(S, {
      score:0, correctCount:0, qIndex:0, streakCorrect:0, streakWrong:0, ballCount:3,
      pendingRepeats:[], repeatScheduledForCurrent:false, lastOp:null, answering:false,
    });
    S.fieldEl = document.getElementById('balloonField');
    document.getElementById('balloonScoreLabel').textContent = '0';
    document.getElementById('comboLabel').textContent = '0';
    showScreen('screen-balloons');
    S.roundActive = true;
    updateProgress();
    spawnQuestionBalloons(nextQuestion());
  }

  async function endRound(){
    S.roundActive = false;
    await recordBalloonsResult(studentName, S.score);
    const rows = await loadBalloonsLeaderboard();
    renderLeaderboard(rows);
    document.getElementById('balloonsResultScore').textContent = S.score + ' pts';
    document.getElementById('balloonsResultSub').textContent =
      studentName + ', acertaste ' + S.correctCount + ' de ' + TOTAL_QUESTIONS + '. ¡Tu puntaje quedó guardado!';
    showScreen('screen-balloons-result');
  }

  // ---------- Persistencia y leaderboard (Supabase) ----------
  async function recordBalloonsResult(name, roundScore){
    if(!supabaseReady) return;
    try{
      const key = normalizeName(name);
      const { data } = await sb.from('students').select('best_score_balloons').eq('name_key', key).single();
      const best = Math.max(data?.best_score_balloons || 0, roundScore);
      await sb.from('students').update({
        best_score_balloons: best,
        last_played_at: new Date().toISOString(),
      }).eq('name_key', key);
    }catch(e){ console.error(e); }
  }

  async function loadBalloonsLeaderboard(limit = 10){
    if(!supabaseReady) return [];
    try{
      // Se pide first_name (columna generada en la base, ver setup.sql) en
      // vez de name completo: así el apellido de ningún niño sale nunca de
      // Supabase hacia el navegador de otro alumno.
      const { data } = await sb.from('students')
        .select('first_name, avatar, best_score_balloons')
        .gt('best_score_balloons', 0)
        .order('best_score_balloons', { ascending: false })
        .limit(limit);
      return data || [];
    }catch(e){ console.error(e); return []; }
  }

  function renderLeaderboard(rows){
    const list = document.getElementById('balloonsLeaderboard');
    list.textContent = ''; // limpia sin innerHTML
    if(!rows.length){
      const li = document.createElement('li');
      li.className = 'lb-row';
      li.textContent = 'Sé el primero en aparecer aquí 🎈';
      list.appendChild(li);
      return;
    }
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      li.className = 'lb-row';
      const rank = document.createElement('span'); rank.className='lb-rank'; rank.textContent = (i+1)+'.';
      const avatar = document.createElement('span'); avatar.className='lb-avatar'; avatar.textContent = r.avatar || '🎈';
      const name = document.createElement('span'); name.className='lb-name'; name.textContent = r.first_name || '';
      const score = document.createElement('span'); score.className='lb-score'; score.textContent = r.best_score_balloons;
      li.append(rank, avatar, name, score);
      list.appendChild(li);
    });
  }

  // balloons.js se carga al final del <body>, después de que el HTML de las
  // pantallas ya fue parseado, así que estos elementos ya existen en el DOM.
  document.getElementById('balloonsPlayAgainBtn').onclick = () => startRound();
  document.getElementById('balloonsBackHomeBtn').onclick = () => showScreen('screen-login');
  document.getElementById('balloonsBackBtn').onclick = () => { S.roundActive = false; showScreen('screen-login'); };

  // getAudioCtx() debe crearse dentro de un gesto de usuario (políticas de
  // autoplay): primeAudio() se llama de forma síncrona en el click de
  // "¡Despegar!" en index.html, antes del await de red que registra al
  // alumno, para no perder ese gesto.
  window.Balloons = { startRound, primeAudio: getAudioCtx };

})();
