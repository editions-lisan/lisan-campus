// Extrait, avec les fonctions mêmes du site, le texte de chaque leçon à enregistrer (morceaux français / arabe)
const fs=require('fs');global.window=global;global.document={};
const D='/home/claude/lisan-campus/site/';
let src='';for(const f of ['data/droit.js','data/romans.js','data/ia.js','data/arabe.js','data/coran.js','data/coran2.js','data/islam.js','data/anglais.js','data/nko.js']) src+=fs.readFileSync(D+f,'utf8')+'\n';
src+=fs.readFileSync(D+'boot.js','utf8').split('\n').filter(l=>l.startsWith('const SUBJECTS'))[0]+'\nglobal.SUBJECTS=SUBJECTS;';
eval(src);
const app=fs.readFileSync(D+'app.js','utf8');
const a=app.indexOf('const ARV ='), b=app.indexOf('function speak(');
const ls=app.match(/const lessonSpeech = .*\n/)[0];
eval('var voices={ar:true,fr:true,en:true};\n'+app.slice(a,app.indexOf('// ---------- écoute : vitesses'))+'\n'+ls+'\nglobal.speechParts=speechParts;global.lessonSpeech=lessonSpeech;global.enSay=enSay;');
const hash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h*33)^t.charCodeAt(i))>>>0;return h.toString(36);};
const chunks=(text,lang)=>{const out=[];speechParts(text,lang).forEach(p=>(p.text.match(/(?:[^.!?;:؟،]|\.(?=\d))+[.!?;:؟،]*/g)||[p.text]).forEach(c=>{if(/[\p{L}\p{N}]/u.test(c))out.push({lang:p.lang,text:c.trim()})}));return out;};
const jobs=[];
for(const s of SUBJECTS){ if(s.noLessonVoice||s.id==='en'||s.space==='anglais') continue;
  for(const l of s.lessons){ const text=lessonSpeech(l); jobs.push({key:s.id+'/'+l.id,h:hash(text),chunks:chunks(text,'fr')}); } }
// dialogues de l'anglais juridique : une voix par personnage
const FEM=/^(Awa|Mrs\.|Ma[iî]tre Bamba|Salimata|Mrs |Mme)/;
for(const l of SUBJECTS.find(x=>x.id==='en').lessons) l.body.forEach((bl,i)=>{ if(!bl.endialog) return; const L=bl.endialog.lines; const all=L.map(x=>x[2]).join(' ');
  jobs.push({key:'en/'+l.id+'#'+i,h:hash(all),dialog:true,chunks:L.map(x=>({lang:FEM.test(x[0])?'enf':'enm',text:x[2]}))}); });
// romans juridiques en anglais : le chapitre entier (narrateur + voix des personnages) et chaque dialogue
const LITF=/^(Akissi|Mariam|The victim|Awa|Apprentice|Judge$)/, voice=w=>w==='Aïcha'?'enf':LITF.test(w)?'enl':'enm';
const sent=t=>{const u=t.replace(/\b(Mr|Mrs|Ms|Dr|Prof|St)\./g,'$1§');return (u.match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g)||[u]).map(x=>x.trim().replace(/§/g,'.')).filter(Boolean);};
for(const lit of SUBJECTS.filter(x=>x.id==='lit'||x.id==='lit2')) for(const l of lit.lessons){ const B=l.body, li=B.findIndex(b=>b.listen);
  if(li>=0){ const ch=[]; B.forEach(b=>{ if(b.enstory) b.enstory.forEach(p=>{sent(p[0]).forEach(x=>ch.push({lang:'enn',text:x}));ch[ch.length-1].gap=0.8;}); if(b.endialog) b.endialog.lines.forEach(x=>ch.push({lang:voice(x[0]),text:x[2]})); });
    jobs.push({key:lit.id+'/'+l.id+'#c',h:hash(B[li].listen),chunks:ch}); }
  B.forEach((b,i)=>{ if(!b.endialog) return; const L=b.endialog.lines; jobs.push({key:lit.id+'/'+l.id+'#'+i,h:hash(L.map(x=>x[2]).join(' ')),dialog:true,chunks:L.map(x=>({lang:voice(x[0]),text:x[2]}))}); }); }
// romans juridiques : chaque paragraphe aussi (réécoute du paragraphe, shadowing ; narrateur ryan, empreinte du texte brut)
for(const lit of SUBJECTS.filter(x=>x.id==='lit'||x.id==='lit2')) for(const l of lit.lessons) l.body.forEach((b,i)=>{ if(!b.enstory) return;
  b.enstory.forEach((p,k)=>jobs.push({key:lit.id+'/'+l.id+'~'+i+'-'+k,h:hash(p[0]),chunks:sent(String(p[0]).replace(/\*\*|\*/g,'')).map(x=>({lang:'enn',text:x}))})); });
// textes de cours de l'anglais juridique (blocs enstory) : chaque paragraphe (bouton du paragraphe ; empreinte du texte brut)
const unmd=t=>String(t).replace(/\*\*|\*/g,'');
for(const l of SUBJECTS.find(x=>x.id==='en').lessons) l.body.forEach((b,i)=>{ if(!b.enstory) return;
  b.enstory.forEach((p,k)=>jobs.push({key:'en/'+l.id+'~'+i+'-'+k,h:hash(p[0]),chunks:sent(unmd(p[0])).map(x=>({lang:'enm',text:x}))})); });
// cartes de révision en anglais (anglais juridique, roman) : chaque mot, une seule fois, voix anglaise
// (texte = plain() du site, celui du bouton « Écouter » ; fichier audio/cartes/<empreinte>.mp3)
const plain=s=>String(s).replace(/\[\[.+?\]\]/g,'').replace(/\*\*|\*/g,''), seen=new Set();
for(const id of ['en','lit','lit2']){ const s=SUBJECTS.find(x=>x.id===id); if(s) s.cards.forEach(c=>{ const t=plain(c[0]), h=hash(t); if(seen.has(h)) return; seen.add(h);
  jobs.push({key:'cartes/'+h,h,card:true,chunks:[{lang:'enm',text:t,gap:0.25}]}); }); }
// espace « Parler anglais » : chaque texte à écouter (data-say), un fichier par texte, rangé par empreinte
// (audio/anglais/<empreinte>.mp3) : mots (mot + exemple), répliques et dialogues entiers (une voix par personnage :
// Awa = lessac, autres femmes = amy, hommes = joe), phrases à répéter et dictées (amy), paires de prononciation (joe),
// chapitres des mini-romans (narrateur ryan) et chacun de leurs paragraphes, cartes de révision (joe).
const AN=new Set(), anJob=(t,chunks,o)=>{ const h=hash(String(t)); if(AN.has(h)) return; AN.add(h); jobs.push(Object.assign({key:'anglais/'+h,h,chunks},o||{})); };
const one=(t,lang)=>sent(unmd(t)).map(x=>({lang,text:x}));
for(const s of SUBJECTS.filter(x=>x.space==='anglais')){ const V=s.voices||{}, vo=w=>w==='Awa'?'enl':V[w]==='f'?'enf':'enm';
  for(const l of s.lessons) for(const b of l.body){
    if(b.envocab) b.envocab.forEach(([e,w,fr,ex])=>anJob(w+'. '+(ex||''),[{lang:'enm',text:w+'.',gap:0.5},...(ex?one(ex,'enm'):[])],{card:true}));
    if(b.endialog){ const L=b.endialog.lines; L.forEach(x=>anJob(x[2],one(x[2],vo(x[0])),{card:true}));
      anJob(L.map(x=>x[2]).join(' '),L.map(x=>({lang:vo(x[0]),text:x[2]})),{dialog:true}); }
    if(b.repeat) b.repeat.forEach(x=>anJob(x[0],one(x[0],'enf'),{card:true}));
    if(b.dictee) b.dictee.forEach(x=>anJob(x[0],one(x[0],'enf'),{card:true}));
    if(b.pairs) b.pairs.forEach(pr=>pr.forEach(x=>anJob(x,[{lang:'enm',text:x,gap:0.25}],{card:true})));
    if(b.enstory) b.enstory.forEach(p=>anJob(p[0],one(p[0],'enn')));
    if(b.listen){ const ch=[]; l.body.forEach(bb=>{ if(bb.enstory) bb.enstory.forEach(p=>{one(p[0],'enn').forEach(x=>ch.push(x));ch[ch.length-1].gap=0.8;}); }); anJob(b.listen,ch); }
  }
  s.cards.forEach(c=>{ const t=plain(c[0]); anJob(t,[{lang:'enm',text:t,gap:0.25}],{card:true}); });
}
// voix anglaise : titres lus d'un seul trait avec le nom (« Mister Gnagne ») et noms locaux dits comme en français (enSay() du site)
for(const j of jobs) for(const c of j.chunks) if(c.lang.startsWith('en')) c.text=enSay(c.text);
// BD des mini-romans (site/data/bd.js) : chaque bulle, avec la voix de son personnage (narration : ryan ; Awa : lessac ;
// autres femmes et fillettes : amy ; hommes et garçons : joe), fichier audio/anglais/<empreinte du texte de la bulle>.mp3
{ const f=D+'data/bd.js'; if(fs.existsSync(f)){ const w={}; new Function('window',fs.readFileSync(f,'utf8'))(w); const BDF=new Set(['grace','adjo','ama','fatou','adjoua','asante','journalist']);
  for(const ep of Object.values(w.BD||{})) for(const p of ep.panels) for(const b of (p.b||[])){ const v=!b.who?'enn':b.who==='awa'?'enl':BDF.has(b.who)?'enf':'enm';
    anJob(b.t,one(b.t,v).map(c=>({lang:c.lang,text:enSay(c.text)})),{card:true}); } } }
if(process.argv[3]==='anglais'){ const out=jobs.filter(j=>j.key.startsWith('anglais/')); jobs.length=0; jobs.push(...out); }
if(process.argv[3]==='cartes'){ const out=jobs.filter(j=>j.card); jobs.length=0; jobs.push(...out); }
fs.writeFileSync(process.argv[2],JSON.stringify(jobs));
console.log(jobs.length,'fichiers', jobs.reduce((n,j)=>n+j.chunks.length,0),'morceaux', jobs.filter(j=>j.chunks.some(c=>c.lang==='ar')).length,'avec arabe');
