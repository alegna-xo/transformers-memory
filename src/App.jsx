import { useState, useEffect, useRef, useMemo } from "react";

const DIFF = {
  recruit: { label: "Autobot Recruit", cols: 4, rows: 3, time: 90, pairs: 6 },
  warrior: { label: "Cybertron Warrior", cols: 4, rows: 4, time: 60, pairs: 8 },
  optimus: { label: "Optimus Mode",      cols: 5, rows: 6, time: 45, pairs: 15 },
};
const EMOJIS = ["🤖","🚗","⚡","🛡️","⚙️","🚀","🔥","💥","🌟","🔩","🎯","🦾","⭐","🔋","🧲"];
const MINI_GAMES = ["reaction","transform","signal","blaster"];
const SIG_COLORS = ["#FFD700","#3388FF","#EE2222","#22CC55"];
const SIG_EMOJIS  = ["⚡","🔵","🔴","💚"];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function buildDeck(pairs) {
  const emojis = shuffle([...EMOJIS]).slice(0, pairs);
  return shuffle([...emojis, ...emojis]).map((emoji, i) => ({ id: i, emoji }));
}

function useSound() {
  const ctxRef = useRef(null);
  const get = () => {
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    return ctxRef.current;
  };
  const t = (freq, type = "sine", dur = 0.12, vol = 0.22, delay = 0) => {
    try {
      const ac = get(); const osc = ac.createOscillator(); const g = ac.createGain();
      osc.connect(g); g.connect(ac.destination); osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime + delay);
      g.gain.setValueAtTime(vol, ac.currentTime + delay);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + delay + dur);
      osc.start(ac.currentTime + delay); osc.stop(ac.currentTime + delay + dur);
    } catch (e) {}
  };
  return {
    flip:    () => t(440,"sine",0.08,0.18),
    match:   () => { t(523,"sine",0.12); t(659,"sine",0.12,0.22,0.1); t(784,"sine",0.15,0.22,0.2); },
    miss:    () => t(130,"sawtooth",0.22,0.28),
    victory: () => [523,659,784,1047].forEach((f,i) => t(f,"sine",0.2,0.3,i*0.12)),
    fail:    () => [220,180,140].forEach((f,i) => t(f,"sawtooth",0.15,0.3,i*0.1)),
    tap:     () => t(400+Math.random()*400,"square",0.04,0.45),
    beep:    (f) => t(f,"sine",0.09,0.28),
    signal:  (i) => t([440,550,660,770][i],"sine",0.14,0.28),
  };
}

function useGlobalStyles() {
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&display=swap";
    document.head.appendChild(link);
    const style = document.createElement("style");
    style.textContent = `
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      body { background: #05050f; -webkit-tap-highlight-color: transparent; }
      .card-wrap { perspective: 700px; }
      .card-inner { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform 0.38s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
      .card-inner.flipped { transform: rotateY(180deg); }
      .card-face { position: absolute; width: 100%; height: 100%; backface-visibility: hidden; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
      .card-back { background: repeating-linear-gradient(45deg,#FFD700,#FFD700 5px,#0c0c1e 5px,#0c0c1e 10px); border: 2px solid #FFD700; cursor: pointer; transition: transform 0.12s; }
      .card-wrap:hover .card-inner:not(.flipped) .card-back { transform: scale(1.06); }
      .card-front { background: #0a0a1e; border: 2px solid #2a2a50; transform: rotateY(180deg); font-size: clamp(1em,4vw,2em); transition: border-color 0.3s, box-shadow 0.3s; }
      .card-front.matched { border-color: #FFD700; box-shadow: 0 0 14px #FFD70066; }
      .orb-btn { background: #FFD700; color: #05050f; border: none; padding: 10px 22px; font-family: 'Orbitron', monospace; font-weight: 700; font-size: 0.82em; cursor: pointer; letter-spacing: 0.06em; transition: all 0.15s; clip-path: polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%); -webkit-user-select: none; user-select: none; }
      .orb-btn:hover { background: #fff; transform: scale(1.04); }
      .orb-btn:active { transform: scale(0.95); }
      .orb-btn.secondary { background: transparent; color: #FFD700; border: 1.5px solid #FFD700; clip-path: none; }
      .orb-btn.secondary:hover { background: #FFD70018; }
      .orb-btn.big { font-size: 1em; padding: 13px 30px; }
      @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:0.5} }
      @keyframes glow   { 0%,100%{box-shadow:0 0 8px #FFD700} 50%{box-shadow:0 0 30px #FFD700,0 0 60px #FFD70055} }
      @keyframes popIn  { from{transform:scale(0) rotate(-8deg);opacity:0} to{transform:scale(1) rotate(0);opacity:1} }
      @keyframes fall   { from{top:-70px} to{top:110%} }
      @keyframes scanline { from{transform:translateY(-100%)} to{transform:translateY(100vh)} }
      @keyframes fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(link); document.head.removeChild(style); };
  }, []);
}

function BgDecor() {
  return (
    <div style={{position:"fixed",inset:0,pointerEvents:"none",overflow:"hidden",zIndex:0}}>
      <div style={{position:"absolute",inset:0,backgroundImage:`linear-gradient(#FFD70008 1px,transparent 1px),linear-gradient(90deg,#FFD70008 1px,transparent 1px)`,backgroundSize:"44px 44px"}}/>
      <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",fontSize:"50vw",opacity:0.018,userSelect:"none",lineHeight:1}}>🤖</div>
      <div style={{position:"absolute",top:0,left:0,right:0,height:"4px",background:"linear-gradient(transparent,#FFD70033,transparent)",animation:"scanline 4s linear infinite"}}/>
    </div>
  );
}

function MenuScreen({ onStart, difficulty, setDifficulty, gameWins }) {
  const hasWins = gameWins[1] > 0 || gameWins[2] > 0;
  return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:22,maxWidth:440,width:"100%",animation:"fadeIn 0.5s ease-out"}}>
      <div>
        <div style={{fontSize:"0.65em",letterSpacing:"0.35em",color:"#FFD700",marginBottom:6}}>✦ TRANSFORMERS ✦</div>
        <h1 style={{fontSize:"clamp(1.7em,7vw,2.6em)",fontWeight:900,lineHeight:1.05,background:"linear-gradient(135deg,#FFD700 30%,#ffffff 50%,#FFD700 70%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",letterSpacing:"0.04em"}}>MEMORY<br/>STRIKE</h1>
        <div style={{color:"#555588",fontSize:"0.7em",marginTop:8,letterSpacing:"0.18em"}}>AUTOBOTS ROLL OUT</div>
      </div>
      {hasWins && (
        <div style={{background:"#0d0d22",border:"1px solid #2a2a50",borderRadius:4,padding:"8px 24px",display:"flex",gap:28,fontSize:"0.8em"}}>
          <span>P1 <b style={{color:"#FFD700"}}>{gameWins[1]}</b></span>
          <span style={{color:"#333360"}}>|</span>
          <span>P2 <b style={{color:"#3388FF"}}>{gameWins[2]}</b></span>
        </div>
      )}
      <div style={{width:"100%"}}>
        <div style={{color:"#555588",fontSize:"0.65em",letterSpacing:"0.25em",marginBottom:10}}>DIFFICULTY</div>
        <div style={{display:"flex",flexDirection:"column",gap:7}}>
          {Object.entries(DIFF).map(([key,{label,pairs,time}]) => (
            <button key={key} className="orb-btn secondary" onClick={() => setDifficulty(key)}
              style={{width:"100%",padding:"11px 16px",borderColor:difficulty===key?"#FFD700":"#252545",background:difficulty===key?"#FFD70014":"transparent",color:difficulty===key?"#FFD700":"#555588",display:"flex",justifyContent:"space-between",alignItems:"center",clipPath:"none",borderRadius:2}}>
              <span>{label}</span>
              <span style={{fontSize:"0.8em",opacity:0.75}}>{pairs} pairs · {time}s</span>
            </button>
          ))}
        </div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10,width:"100%"}}>
        <button className="orb-btn big" style={{width:"100%"}} onClick={() => onStart(difficulty)}>▶ ROLL OUT</button>
        <div style={{color:"#333360",fontSize:"0.65em",letterSpacing:"0.12em"}}>2 PLAYERS · MATCH CARDS · WIN THE MINI-GAME</div>
      </div>
    </div>
  );
}

function PlayerBadge({ player, score, active }) {
  const color = player === 1 ? "#FFD700" : "#3388FF";
  return (
    <div style={{textAlign:player===1?"left":"right",padding:"4px 10px",borderLeft:player===1&&active?`3px solid ${color}`:"3px solid transparent",borderRight:player===2&&active?`3px solid ${color}`:"3px solid transparent",transition:"border-color 0.3s"}}>
      <div style={{fontSize:"0.6em",letterSpacing:"0.18em",color,animation:active?"pulse 1.4s infinite":"none"}}>P{player}</div>
      <div style={{fontSize:"1.5em",fontWeight:900}}>{score}</div>
    </div>
  );
}

function CardTile({ card, isFlipped, isMatched, onClick }) {
  return (
    <div className="card-wrap" onClick={onClick} style={{aspectRatio:"3/4"}}>
      <div className={`card-inner${isFlipped?" flipped":""}`}>
        <div className="card-face card-back"/>
        <div className={`card-face card-front${isMatched?" matched":""}`}>{card.emoji}</div>
      </div>
    </div>
  );
}

function GameBoard({ cards, flipped, matched, scores, currentPlayer, timer, difficulty, onCardClick }) {
  const { cols, time } = DIFF[difficulty];
  const pct = timer / time;
  const timerColor = pct > 0.5 ? "#22CC55" : pct > 0.25 ? "#FFD700" : "#EE2222";
  return (
    <div style={{position:"relative",zIndex:1,width:"100%",maxWidth:580,display:"flex",flexDirection:"column",alignItems:"center",gap:10,animation:"fadeIn 0.4s ease-out"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",width:"100%",padding:"8px 4px",background:"#0d0d22",border:"1px solid #2a2a50",borderRadius:4}}>
        <PlayerBadge player={1} score={scores[1]} active={currentPlayer===1}/>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:"1.5em",fontWeight:900,color:timerColor,animation:timer<=10?"pulse 0.7s infinite":"none"}}>{timer}s</div>
          <div style={{width:72,height:4,background:"#1a1a35",borderRadius:2,marginTop:4}}>
            <div style={{width:`${pct*100}%`,height:"100%",background:timerColor,borderRadius:2,transition:"width 1s linear, background 1s"}}/>
          </div>
        </div>
        <PlayerBadge player={2} score={scores[2]} active={currentPlayer===2}/>
      </div>
      <div style={{fontSize:"0.62em",letterSpacing:"0.22em",color:"#FFD700",animation:"pulse 1.6s infinite"}}>PLAYER {currentPlayer}'S TURN</div>
      <div style={{display:"grid",gridTemplateColumns:`repeat(${cols}, 1fr)`,gap:"clamp(4px,1.8vw,10px)",width:"100%"}}>
        {cards.map((card, i) => (
          <CardTile key={card.id} card={card} isFlipped={flipped.includes(i)||matched.has(i)} isMatched={matched.has(i)} onClick={() => onCardClick(i)}/>
        ))}
      </div>
    </div>
  );
}

function ReactionTap({ onWin, onLose, sound }) {
  const [phase, setPhase] = useState("waiting");
  const [won, setWon] = useState(null);
  const doneRef = useRef(false);
  const compRef = useRef(null);
  useEffect(() => {
    const delay = 1100 + Math.random() * 2200;
    const t = setTimeout(() => {
      setPhase("ready"); sound.beep(440);
      compRef.current = setTimeout(() => {
        if (!doneRef.current) { doneRef.current=true; setWon(false); setPhase("done"); sound.fail(); }
      }, 2600);
    }, delay);
    return () => { clearTimeout(t); clearTimeout(compRef.current); };
  }, []);
  const handleTap = () => {
    if (phase !== "ready" || doneRef.current) return;
    doneRef.current = true; clearTimeout(compRef.current);
    setWon(true); setPhase("done"); sound.victory();
  };
  useEffect(() => {
    if (phase === "done" && won !== null) {
      const t = setTimeout(() => won ? onWin() : onLose(), 2200);
      return () => clearTimeout(t);
    }
  }, [phase, won]);
  return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:28}}>
      <div><div style={{fontSize:"0.62em",letterSpacing:"0.3em",color:"#555588",marginBottom:6}}>MINI GAME</div>
        <h2 style={{color:"#FFD700",fontSize:"1.5em",fontWeight:900}}>REACTION TAP</h2></div>
      {phase==="waiting" && <><div style={{color:"#555588",fontSize:"0.8em",animation:"pulse 1s infinite"}}>STANDBY... BUMBLEBEE IS INCOMING</div><div style={{fontSize:"5em",opacity:0.2}}>🚗</div><div style={{color:"#333360",fontSize:"0.7em"}}>TAP HIM WHEN HE APPEARS!</div></>}
      {phase==="ready" && <button onClick={handleTap} style={{background:"none",border:"none",cursor:"pointer",fontSize:"7em",animation:"glow 0.4s infinite",filter:"drop-shadow(0 0 24px #FFD700)"}}>🚗</button>}
      {phase==="done" && <div style={{fontSize:"1.3em",fontWeight:700,animation:"popIn 0.4s ease-out",lineHeight:1.8}}>{won?"⚡ AUTOBOT WINS!\nBUMBLEBEE IS SAFE!":"💀 TOO SLOW!\nDECEPTICONS GOT HIM!"}</div>}
    </div>
  );
}

function TransformRush({ onWin, onLose, sound }) {
  const [phase, setPhase] = useState("countdown");
  const [count, setCount] = useState(3);
  const [taps, setTaps]   = useState(0);
  const [timeLeft, setTimeLeft] = useState(3);
  const [won, setWon]     = useState(null);
  const [compTarget] = useState(() => 10 + Math.floor(Math.random() * 9));
  const tapsRef=useRef(0); const doneRef=useRef(false); const intervalRef=useRef(null);
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count <= 0) { setPhase("mashing"); return; }
    const t = setTimeout(() => { sound.beep(500+count*80); setCount(c=>c-1); }, 700);
    return () => clearTimeout(t);
  }, [count, phase]);
  useEffect(() => {
    if (phase !== "mashing") return;
    intervalRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(intervalRef.current);
          if (!doneRef.current) { doneRef.current=true; const w=tapsRef.current>compTarget; setWon(w); setPhase("done"); w?sound.victory():sound.fail(); }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [phase]);
  const handleMash = () => {
    if (phase !== "mashing" || doneRef.current) return;
    sound.tap(); tapsRef.current++; setTaps(t=>t+1);
  };
  useEffect(() => {
    if (phase === "done" && won !== null) { const t=setTimeout(()=>won?onWin():onLose(),2000); return ()=>clearTimeout(t); }
  }, [phase, won]);
  return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:20}}>
      <div><div style={{fontSize:"0.62em",letterSpacing:"0.3em",color:"#555588",marginBottom:6}}>MINI GAME</div>
        <h2 style={{color:"#FFD700",fontSize:"1.5em",fontWeight:900}}>TRANSFORM RUSH</h2></div>
      {phase==="countdown" && <div style={{fontSize:count===0?"2.5em":"4em",fontWeight:900,color:"#FFD700",animation:"popIn 0.25s ease-out"}}>{count===0?"TRANSFORM!":count}</div>}
      {phase==="mashing" && <>
        <div style={{display:"flex",gap:36,fontSize:"0.85em"}}>
          <div>YOU <span style={{color:"#FFD700",fontSize:"1.6em",fontWeight:900}}>{taps}</span></div>
          <div style={{color:"#555588"}}>vs</div>
          <div>CPU <span style={{color:"#EE2222",fontSize:"1.6em",fontWeight:900}}>{compTarget}</span></div>
        </div>
        <div style={{color:timeLeft<=1?"#EE2222":"#555588",fontSize:"0.8em",animation:timeLeft<=1?"pulse 0.6s infinite":"none"}}>{timeLeft}s</div>
        <button
          onPointerDown={(e)=>{e.currentTarget.style.transform="scale(0.88)";handleMash();}}
          onPointerUp={(e)=>{e.currentTarget.style.transform="scale(1)";}}
          style={{background:"#FFD700",color:"#05050f",border:"none",borderRadius:"50%",width:148,height:148,fontSize:"0.9em",fontWeight:900,fontFamily:"'Orbitron',monospace",cursor:"pointer",letterSpacing:"0.04em",boxShadow:"0 0 36px #FFD70088",transition:"transform 0.06s",WebkitUserSelect:"none",userSelect:"none",touchAction:"manipulation"}}>
          TRANS<br/>FORM!
        </button>
        <div style={{color:"#333360",fontSize:"0.7em"}}>MASH AS FAST AS YOU CAN!</div>
      </>}
      {phase==="done" && <div style={{fontSize:"1.2em",fontWeight:700,animation:"popIn 0.4s ease-out",lineHeight:1.8}}>{won?`⚡ ${taps} vs ${compTarget}\nAUTOBOTS WIN!`:`💀 ${taps} vs ${compTarget}\nCOMPUTER WINS!`}</div>}
    </div>
  );
}

function SignalIntercept({ onWin, onLose, sound }) {
  const SEQ_LEN = 4;
  const [sequence] = useState(() => Array.from({length:SEQ_LEN},()=>Math.floor(Math.random()*4)));
  const [phase, setPhase] = useState("showing");
  const [litIdx, setLitIdx] = useState(-1);
  const [flashIdx, setFlashIdx] = useState(null);
  const [inputSeq, setInputSeq] = useState([]);
  const [won, setWon] = useState(null);
  const doneRef = useRef(false);
  useEffect(() => {
    if (phase !== "showing") return;
    let i = 0;
    const show = () => {
      if (i >= sequence.length) { setTimeout(()=>{setLitIdx(-1);setPhase("input");},500); return; }
      setTimeout(()=>{ setLitIdx(i); sound.signal(sequence[i]); setTimeout(()=>{setLitIdx(-1); i++; show();},480); },220);
    };
    const t = setTimeout(show, 900);
    return () => clearTimeout(t);
  }, [phase]);
  const handleInput = (idx) => {
    if (phase !== "input" || doneRef.current) return;
    sound.signal(idx); setFlashIdx(idx); setTimeout(()=>setFlashIdx(null),180);
    const newSeq = [...inputSeq, idx]; setInputSeq(newSeq);
    const pos = newSeq.length - 1;
    if (newSeq[pos] !== sequence[pos]) { doneRef.current=true; setWon(false); setPhase("done"); sound.fail(); return; }
    if (newSeq.length === sequence.length) { doneRef.current=true; setWon(true); setPhase("done"); sound.victory(); }
  };
  useEffect(() => {
    if (phase === "done" && won !== null) { const t=setTimeout(()=>won?onWin():onLose(),2000); return ()=>clearTimeout(t); }
  }, [phase, won]);
  return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:22}}>
      <div><div style={{fontSize:"0.62em",letterSpacing:"0.3em",color:"#555588",marginBottom:6}}>MINI GAME</div>
        <h2 style={{color:"#FFD700",fontSize:"1.5em",fontWeight:900}}>SIGNAL INTERCEPT</h2></div>
      <div style={{color:"#555588",fontSize:"0.78em",minHeight:"1.2em"}}>{phase==="showing"?"MEMORIZE THE SIGNAL...":phase==="input"?"REPEAT THE SEQUENCE!":""}</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        {[0,1,2,3].map(i=>{
          const active=litIdx===i||flashIdx===i;
          return (<button key={i} onClick={()=>handleInput(i)} style={{width:78,height:78,border:`3px solid ${SIG_COLORS[i]}`,borderRadius:10,cursor:phase==="input"?"pointer":"default",background:active?SIG_COLORS[i]:`${SIG_COLORS[i]}22`,fontSize:"1.7em",transition:"all 0.1s",boxShadow:active?`0 0 24px ${SIG_COLORS[i]}`:"none",transform:active?"scale(1.14)":"scale(1)",touchAction:"manipulation"}}>{SIG_EMOJIS[i]}</button>);
        })}
      </div>
      {phase==="input" && <div style={{color:"#555588",fontSize:"0.75em"}}>{inputSeq.length} / {sequence.length}</div>}
      {phase==="done" && <div style={{fontSize:"1.2em",fontWeight:700,animation:"popIn 0.4s ease-out",lineHeight:1.8}}>{won?"📡 SIGNAL LOCKED!\nAUTOBOT WINS!":"📡 SIGNAL LOST!\nCOMPUTER WINS!"}</div>}
    </div>
  );
}

function EnergyBlaster({ onWin, onLose, sound }) {
  const NEEDED = 5;
  const [enemies, setEnemies] = useState([]);
  const [blasted, setBlasted] = useState(0);
  const [timeLeft, setTimeLeft] = useState(6);
  const [phase, setPhase] = useState("playing");
  const [won, setWon] = useState(null);
  const blasRef=useRef(0); const doneRef=useRef(false); const idRef=useRef(0);
  const stars = useMemo(()=>Array.from({length:22},(_,i)=>({id:i,x:Math.random()*96,y:Math.random()*96,s:1+Math.random()*2})),[]);
  useEffect(()=>{
    if (phase!=="playing") return;
    const interval=setInterval(()=>{ setEnemies(e=>[...e,{id:idRef.current++,x:4+Math.random()*86,dur:2.2+Math.random()*1.4}]); },650);
    return ()=>clearInterval(interval);
  },[phase]);
  useEffect(()=>{
    if (phase!=="playing") return;
    const interval=setInterval(()=>{
      setTimeLeft(t=>{
        if (t<=1) { clearInterval(interval); if (!doneRef.current){doneRef.current=true;const w=blasRef.current>=NEEDED;setWon(w);setPhase("done");w?sound.victory():sound.fail();} return 0; }
        return t-1;
      });
    },1000);
    return ()=>clearInterval(interval);
  },[phase]);
  const handleBlast=(id)=>{
    if (doneRef.current) return;
    sound.tap(); setEnemies(e=>e.filter(x=>x.id!==id)); blasRef.current++;
    setBlasted(b=>{ const nb=b+1; if(nb>=NEEDED&&!doneRef.current){doneRef.current=true;setWon(true);setPhase("done");sound.victory();} return nb; });
  };
  useEffect(()=>{ if(phase==="done"&&won!==null){const t=setTimeout(()=>won?onWin():onLose(),2000);return ()=>clearTimeout(t);} },[phase,won]);
  return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",width:"100%",maxWidth:360}}>
      <div><div style={{fontSize:"0.62em",letterSpacing:"0.3em",color:"#555588",marginBottom:4}}>MINI GAME</div>
        <h2 style={{color:"#FFD700",fontSize:"1.5em",fontWeight:900,marginBottom:10}}>ENERGON BLASTER</h2></div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,fontSize:"0.82em"}}>
        <span>BLASTED: <b style={{color:"#FFD700"}}>{blasted}/{NEEDED}</b></span>
        <span style={{color:timeLeft<=2?"#EE2222":"#555588",animation:timeLeft<=2?"pulse 0.6s infinite":"none"}}>{timeLeft}s</span>
      </div>
      <div style={{position:"relative",height:290,overflow:"hidden",background:"#07071a",border:"1px solid #2a2a50",borderRadius:10}}>
        {stars.map(s=><div key={s.id} style={{position:"absolute",left:`${s.x}%`,top:`${s.y}%`,width:s.s,height:s.s,background:"#ffffff55",borderRadius:"50%"}}/>)}
        {phase==="playing"&&enemies.map(e=>(
          <button key={e.id} onClick={()=>handleBlast(e.id)} style={{position:"absolute",left:`${e.x}%`,background:"none",border:"none",cursor:"pointer",fontSize:"2.2em",animation:`fall ${e.dur}s linear forwards`,filter:"drop-shadow(0 0 8px #EE2222)",touchAction:"manipulation",padding:2}}>💀</button>
        ))}
        {phase==="done"&&<div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Orbitron',monospace",fontWeight:700,fontSize:"1em",animation:"popIn 0.4s ease-out",padding:16,lineHeight:1.6,color:won?"#FFD700":"#EE2222"}}>{won?"💥 DECEPTICONS\nDESTROYED!":"💀 TOO MANY\nESCAPED!"}</div>}
      </div>
    </div>
  );
}

const MINI_NAMES = {reaction:"Reaction Tap",transform:"Transform Rush",signal:"Signal Intercept",blaster:"Energon Blaster"};
const MINI_DESCS = {
  reaction: ["🚗 Bumblebee will appear on screen.","TAP him before the Decepticons attack!","You have 2.5 seconds — be FAST!"],
  transform: ["⚙️ MASH the TRANSFORM button","as fast as you can in 3 seconds!","Beat the computer's score to win!"],
  signal: ["📡 Watch the signal sequence carefully,","then repeat it exactly!","Don't break the signal chain!"],
  blaster: ["💥 Decepticons are falling from above!","Blast 5 of them before time runs out!","You have 6 seconds. FIRE!"],
};

function MiniGameScreen({ type, roundWinner, scores, onResult, sound }) {
  const [started, setStarted] = useState(false);
  const challenger = roundWinner==="tie"?(scores[1]>=scores[2]?1:2):roundWinner;
  const other = challenger===1?2:1;
  if (!started) return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:20,maxWidth:400,width:"100%",animation:"fadeIn 0.4s ease-out"}}>
      <div><div style={{fontSize:"0.62em",letterSpacing:"0.3em",color:"#555588",marginBottom:6}}>MINI GAME UNLOCKED</div>
        <h2 style={{color:"#FFD700",fontSize:"1.7em",fontWeight:900}}>{MINI_NAMES[type]}</h2></div>
      <div style={{background:"#0d0d22",border:"1px solid #2a2a50",borderRadius:6,padding:"14px 18px",fontSize:"0.8em",lineHeight:1.9,color:"#8888BB"}}>
        {MINI_DESCS[type].map((line,i)=><div key={i} style={i===2?{color:"#FFD700",marginTop:4,fontSize:"0.95em"}:{}}>{line}</div>)}
      </div>
      <div style={{background:"#0d0d22",border:"1px solid #333360",borderRadius:4,padding:"10px 18px",fontSize:"0.78em",color:"#8888BB",lineHeight:1.7}}>
        🏆 <b style={{color:"#FFD700"}}>Player {challenger}</b> won the memory round!<br/>
        Win this mini-game to claim the round!<br/>
        <span style={{color:"#EE2222",fontSize:"0.9em"}}>Lose and Player {other} steals the victory! 😱</span>
      </div>
      <button className="orb-btn big" onClick={()=>setStarted(true)}>▶ LET'S GO!</button>
    </div>
  );
  const props = { onWin:()=>onResult(challenger), onLose:()=>onResult(other), sound };
  if (type==="reaction")  return <ReactionTap   {...props}/>;
  if (type==="transform") return <TransformRush  {...props}/>;
  if (type==="signal")    return <SignalIntercept {...props}/>;
  if (type==="blaster")   return <EnergyBlaster  {...props}/>;
}

function RoundEndScreen({ miniGameWinner, gameWins, onPlayAgain, onMenu }) {
  return (
    <div style={{position:"relative",zIndex:1,textAlign:"center",display:"flex",flexDirection:"column",alignItems:"center",gap:22,maxWidth:400,width:"100%",animation:"fadeIn 0.5s ease-out"}}>
      <div style={{fontSize:"4em",animation:"popIn 0.5s cubic-bezier(0.175,0.885,0.32,1.275)"}}>🏆</div>
      <div>
        <div style={{fontSize:"0.65em",letterSpacing:"0.25em",color:"#555588",marginBottom:6}}>ROUND WINNER</div>
        <h2 style={{fontSize:"clamp(1.5em,6vw,2.2em)",fontWeight:900,background:"linear-gradient(135deg,#FFD700,#fff)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>PLAYER {miniGameWinner}</h2>
      </div>
      <div style={{display:"flex",gap:0,background:"#0d0d22",border:"1px solid #2a2a50",borderRadius:4,overflow:"hidden",fontSize:"0.9em"}}>
        {[1,2].map((p,i)=>(
          <div key={p} style={{padding:"12px 28px",textAlign:"center",borderRight:i===0?"1px solid #2a2a50":"none",background:p===miniGameWinner?"#FFD70010":"transparent"}}>
            <div style={{fontSize:"0.65em",letterSpacing:"0.18em",color:p===1?"#FFD700":"#3388FF",marginBottom:4}}>P{p}</div>
            <div style={{fontSize:"1.6em",fontWeight:900}}>{gameWins[p]}</div>
          </div>
        ))}
      </div>
      <div style={{display:"flex",gap:12}}>
        <button className="orb-btn" onClick={onPlayAgain}>▶ AGAIN</button>
        <button className="orb-btn secondary" onClick={onMenu}>⌂ MENU</button>
      </div>
    </div>
  );
}

export default function App() {
  useGlobalStyles();
  const [phase,setPhase]=useState("menu");
  const [difficulty,setDifficulty]=useState("recruit");
  const [cards,setCards]=useState([]);
  const [flipped,setFlipped]=useState([]);
  const [matched,setMatched]=useState(new Set());
  const [scores,setScores]=useState({1:0,2:0});
  const [currentPlayer,setCurrentPlayer]=useState(1);
  const [timer,setTimer]=useState(90);
  const [roundWinner,setRoundWinner]=useState(null);
  const [miniGame,setMiniGame]=useState(null);
  const [miniGameWinner,setMiniGameWinner]=useState(null);
  const [gameWins,setGameWins]=useState({1:0,2:0});
  const [locked,setLocked]=useState(false);
  const sound=useSound();
  const timerRef=useRef(null); const scoresRef=useRef({1:0,2:0});
  const matchedRef=useRef(new Set()); const cardsRef=useRef([]);
  const endCalledRef=useRef(false);

  const endMemoryPhase=()=>{
    if (endCalledRef.current) return;
    endCalledRef.current=true; clearInterval(timerRef.current);
    const sc=scoresRef.current;
    const winner=sc[1]>sc[2]?1:sc[2]>sc[1]?2:"tie";
    setRoundWinner(winner);
    setMiniGame(MINI_GAMES[Math.floor(Math.random()*MINI_GAMES.length)]);
    setPhase("miniGame");
  };

  const startGame=(diff)=>{
    const d=diff||difficulty; const {pairs,time}=DIFF[d];
    const newCards=buildDeck(pairs);
    cardsRef.current=newCards; matchedRef.current=new Set();
    scoresRef.current={1:0,2:0}; endCalledRef.current=false;
    setCards(newCards); setFlipped([]); setMatched(new Set());
    setScores({1:0,2:0}); setCurrentPlayer(1); setTimer(time);
    setRoundWinner(null); setMiniGame(null); setMiniGameWinner(null);
    setLocked(false); setPhase("playing");
  };

  useEffect(()=>{
    if (phase!=="playing") return;
    timerRef.current=setInterval(()=>{
      setTimer(t=>{ if(t<=1){endMemoryPhase();return 0;} return t-1; });
    },1000);
    return ()=>clearInterval(timerRef.current);
  },[phase]);

  const handleCardClick=(idx)=>{
    if (locked||phase!=="playing") return;
    if (flipped.includes(idx)||matchedRef.current.has(idx)) return;
    sound.flip();
    const newFlipped=[...flipped,idx]; setFlipped(newFlipped);
    if (newFlipped.length===2) {
      setLocked(true);
      const [a,b]=newFlipped;
      if (cardsRef.current[a].emoji===cardsRef.current[b].emoji) {
        sound.match();
        setTimeout(()=>{
          const nm=new Set(matchedRef.current); nm.add(a); nm.add(b);
          matchedRef.current=nm; setMatched(new Set(nm));
          const newSc={...scoresRef.current,[currentPlayer]:scoresRef.current[currentPlayer]+1};
          scoresRef.current=newSc; setScores({...newSc});
          setFlipped([]); setLocked(false);
          if (nm.size===cardsRef.current.length) endMemoryPhase();
        },600);
      } else {
        sound.miss();
        setTimeout(()=>{ setFlipped([]); setLocked(false); setCurrentPlayer(p=>p===1?2:1); },950);
      }
    }
  };

  const handleMiniGameResult=(winner)=>{
    setMiniGameWinner(winner); setGameWins(w=>({...w,[winner]:w[winner]+1}));
    sound.victory(); setPhase("roundEnd");
  };

  return (
    <div style={{minHeight:"100vh",background:"#05050f",color:"#E0E0FF",fontFamily:"'Orbitron','Courier New',monospace",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"16px",position:"relative",overflow:"hidden"}}>
      <BgDecor/>
      {phase==="menu"     && <MenuScreen     onStart={startGame} difficulty={difficulty} setDifficulty={setDifficulty} gameWins={gameWins}/>}
      {phase==="playing"  && <GameBoard      cards={cards} flipped={flipped} matched={matched} scores={scores} currentPlayer={currentPlayer} timer={timer} difficulty={difficulty} onCardClick={handleCardClick}/>}
      {phase==="miniGame" && <MiniGameScreen type={miniGame} roundWinner={roundWinner} scores={scores} onResult={handleMiniGameResult} sound={sound}/>}
      {phase==="roundEnd" && <RoundEndScreen miniGameWinner={miniGameWinner} gameWins={gameWins} onPlayAgain={()=>startGame(difficulty)} onMenu={()=>setPhase("menu")}/>}
    </div>
  );
}