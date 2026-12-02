const app=document.querySelector('#app'),nav=document.querySelector('#nav');
let state;try{state=JSON.parse(localStorage.lexifield)}catch{};state={saved:[],known:[],...state};
const persist=()=>localStorage.setItem('lexifield',JSON.stringify(state));
const btn=(label,act,cls='secondary')=>`<button class="${cls}" data-act="${act}">${label}</button>`;
const panel=(title,sub,extra='')=>`<div class="eyebrow">GRE VOCABULARY</div><h1>${title}</h1><p class="subtitle">${sub}</p>${extra}`;
const decksArt=[
'<g transform="translate(5,-3) rotate(-7 86 55)">'+[0,1,2].map((k)=>`<g transform="translate(${k%2*7} ${k*17})"><path fill="#cfdbc2" d="M35 46L94 24 139 38 79 60Z M35 46Q29 51 35 57L79 71 139 49V38L79 60Z"/><path d="M79 60Q75 65 79 71 M82 63L135 43 M82 66L135 46 M43 46L94 28 129 38 79 56Z"/></g>`).join('')+'</g>',
'<path fill="#e5ccaa" d="M10 85L55 40 65 47 91 14 122 55 132 42 174 85Z"/><path d="M10 85L64 49 70 48 91 14 82 45 92 39 103 49 101 35 122 55 M132 42L125 61 134 54 148 69 M55 40L51 56 57 50 65 53"/>'+Array.from({length:16},(_,i)=>`<path d="M${22+i*7} 84l${20+i%3*4} -${12+i%4*6}"/>`).join('')+'<circle cx="130" cy="23" r="9"/>',
'<g transform="rotate(-25 90 55)"><circle cx="90" cy="55" r="35"/><ellipse cx="90" cy="55" rx="56" ry="11"/><ellipse cx="90" cy="55" rx="35" ry="13" transform="rotate(80 90 55)"/><ellipse cx="90" cy="55" rx="35" ry="23"/><path d="M90 10v90 M36 55h108"/><circle cx="142" cy="59" r="3" fill="currentColor"/></g><path d="M33 22v8m-4-4h8m105 45v8m-4-4h8"/>' ];
const deckWords=d=>words.slice(d*20,d*20+20);
const clean=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function picture(w,lazy=true){return `<img class="word-image" width="504" height="232" src="pictures/${w.i}.webp" alt="${clean(w.caption)}" ${lazy?'loading="lazy"':''}>`}
function mnemonic(w,revealed=true){return `<figure class="mnemonic">${picture(w,false)}${revealed?`<figcaption>${clean(w.caption)}</figcaption>`:''}</figure>`}
function deckCard(d){
  const items=deckWords(d),total=items.length,k=items.filter(w=>state.known.includes(w.i)).length;
  const art=d<3?`<div class="art a${d}"><svg aria-hidden="true" viewBox="0 0 180 105" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">${decksArt[d]}</svg></div>`:picture(items[0]);
  return `<button class="deck" data-act="deck:${d}">${art}<div class="details"><span class="meta">Deck ${d+1} · ${total} words</span><h3>${clean(decks[d])}</h3>${d<3?`<p>${descriptions[d]}</p>`:''}<div class="bar"><b style="width:${100*k/total}%"></b></div><small>${k} of ${total} mastered</small></div></button>`;
}
const sortedWords = [...words].sort((a, b) => a.word.localeCompare(b.word));
const wordsPerPage = 18;

function matchingWords(source, search, includeId) {
  const needle = search.trim().toLowerCase();
  return sortedWords.filter(w =>
    (source !== 'review' || state.saved.includes(w.i) || w.i === includeId) &&
    (w.word + ' ' + w.def).toLowerCase().includes(needle));
}

function wordRoute(id, source, search) {
  if (!source) return 'word/' + id;
  const params = new URLSearchParams({from: source});
  if (search) params.set('q', search);
  return `word/${id}?${params}`;
}

function wordTile(w, source, search) {
  const route = clean(wordRoute(w.i, source, search));
  return `<button class="tile" data-act="go:${route}">${picture(w)}<div class="details"><span class="meta">${clean(w.pos)}</span><h3>${clean(w.word)}</h3><p>${clean(w.def)}</p></div></button>`;
}

function openWord() {
  const [path, search] = location.hash.slice(1).split('?');
  const match = /^word\/(\d+)$/.exec(path);
  const word = match && words[Number(match[1])];
  if (!word) return null;

  const params = new URLSearchParams(search);
  const from = params.get('from');
  const source = from === 'bank' || from === 'review' ? from : '';
  const term = source ? params.get('q') || '' : '';
  let list = matchingWords(source, term, word.i);
  if (!list.includes(word)) list = sortedWords;
  return {word, source, term, list, index: list.indexOf(word)};
}

function wordNavigation(view) {
  const count = view.list.length;
  const button = (label, step) => {
    const disabled = !view.list[view.index + step];
    return `<button class="secondary" data-act="wordstep:${step}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  };
  return `<nav class="word-navigation" aria-label="Browse words">${button('Previous', -1)}<p class="word-position" aria-live="polite">Word ${(view.index + 1).toLocaleString('en-US')} of ${count.toLocaleString('en-US')}</p>${button('Next word', 1)}</nav>`;
}

function moveWord(step) {
  const view = openWord();
  const next = view?.list[view.index + step];
  if (!next) return false;

  history.pushState(null, '', '#' + wordRoute(next.i, view.source, view.term));
  render();
  const card = app.querySelector('.word-view');
  card.querySelector('h1').focus({preventScroll: true});
  window.scrollTo(0, 0);
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.animate([{transform: `translateX(${24 * step}px)`, opacity: 0.55}, {transform: 'translateX(0)', opacity: 1}],
      {duration: 180, easing: 'ease-out'});
  }
  return true;
}
let bankPage=0,deckPage=0,query='';
function pager(page,size,act){
  return size>1?`<nav class="pager" aria-label="Pagination"><button class="secondary" data-act="${act}:${page-1}" ${page===0?'disabled':''}>Previous</button><span>Page ${page+1} of ${size}</span><button class="secondary" data-act="${act}:${page+1}" ${page+1===size?'disabled':''}>Next</button></nav>`:'';
}
function renderBank(review){
  const sub=review?'Revisit words you saved or missed in practice.':'Search by word or meaning, then open a card to see its illustration and example.';
  app.innerHTML=panel(review?'Review list':'Word bank',sub)+`<div class="actions"><input id="search" aria-label="Search words" placeholder="Search words or meanings…" value="${clean(query)}" type="search">${review&&state.saved.length?btn('Practice saved words','practice','primary'):''}</div><section id="rows"></section>`;
  const update=()=>{
    const needle=query.trim().toLowerCase();
    const source = review ? 'review' : 'bank';
    const rows = matchingWords(source, query);
    const numPages=Math.max(1,Math.ceil(rows.length/wordsPerPage));
    bankPage=Math.min(bankPage,numPages-1);
    const start=bankPage*wordsPerPage;
    const empty=needle?'No matching words.':'Your review list is empty. Open a word and choose “Save for review.”';
    document.querySelector('#rows').innerHTML=rows.length?`<p class="result-count">Showing ${start+1}–${Math.min(start+wordsPerPage,rows.length)} of ${rows.length.toLocaleString('en-US')} words</p><div class="tiles">${rows.slice(start,start+wordsPerPage).map(w=>wordTile(w, source, query)).join('')}</div>${pager(bankPage,numPages,'bankpage')}`:`<div class="card">${empty}</div>`;
  };
  document.querySelector('#search').oninput=e=>{query=e.target.value;bankPage=0;update()};
  update();
}
const date=new Date(),daily=words[(Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)%words.length)];
let session=null;
let lastRandomDeck = -1;
const randomDeckButton = () => btn('Random deck', 'randomdeck', 'primary');
function go(hash){if(location.hash==='#'+hash)render();else location.hash=hash;window.scrollTo(0,0)}
function render(){let route=location.hash.slice(1)||'studio';nav.innerHTML=['studio','bank','review'].map((r,i)=>btn(['Study studio','Word bank','Review list'][i],'go:'+r,'navbtn '+((r===route||(r==='studio'&&['session','decks'].includes(route)))?'active':''))).join('');
if(route==='session'&&session){showSession();return}
if (route.startsWith('word/')) {
  const view = openWord();
  if (view) {
    const label = view.source === 'review' ? 'Back to review list' : 'Back to word bank';
    app.innerHTML = `<div class="word-reader">${btn(label, 'wordback', 'link')}${wordNavigation(view)}${wordCard(view.word)}</div>`;
    return;
  }
}
if(route==='bank'||route==='review'){renderBank(route==='review');return}
if(route==='decks'){
  app.innerHTML=panel('Study decks','Start with the three introductory decks, then explore the alphabetical collection.')+`<div class="actions">${randomDeckButton()}</div><div class="sectiontitle"><h2>All decks</h2><small>${decks.length} decks · ${words.length.toLocaleString('en-US')} words</small></div><div class="grid">${decks.slice(deckPage*9,deckPage*9+9).map((_,i)=>deckCard(deckPage*9+i)).join('')}</div>${pager(deckPage,Math.ceil(decks.length/9),'deckpage')}`;return;
}
app.innerHTML=panel('Vocabulary studio',`Learn ${words.length.toLocaleString('en-US')} GRE words with illustrated flashcards and sentence practice.`)+`<section class="hero"><img src="botanical.svg" alt=""><div class="meta">✧ &nbsp; Word of the day</div><h2>${clean(daily.word)}</h2><span class="pos">${clean(daily.pos)}</span><p class="meaning">${clean(daily.def)}</p>${btn('Explore word','go:word/'+daily.i,'primary')}</section><div class="sectiontitle"><h2>Study decks</h2></div><div class="actions">${randomDeckButton()}${btn('Browse all '+decks.length+' decks','go:decks')}</div><div class="grid" style="margin-top:16px">${[0,1,2].map(deckCard).join('')}</div><div class="sectiontitle"><h2>Illustrated word bank</h2>${btn('View all words','go:bank','textbutton')}</div><div class="tiles">${[0,21,53].map(i=>wordTile(words[i])).join('')}</div>`;}
function sentence(w){return w.example.replace('___',w.example.startsWith('___')?w.word:w.word.toLowerCase())}
function saveButton(w){return btn(state.saved.includes(w.i)?'Remove from review':'Save for review','save:'+w.i)}
function wordCard(w){return `<article class="card word-view"><span class="meta">${clean(decks[w.deck])}</span><h1 class="big" tabindex="-1">${clean(w.word)}</h1><span class="pos">${w.pos}</span><p>${clean(w.def)}</p>${mnemonic(w)}<blockquote>${clean(sentence(w))}</blockquote><div class="actions">${saveButton(w)}${btn('Practice this word','single:'+w.i,'primary')}</div></article>`}
function shuffle(arr){let a=[...arr];for(let j=a.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}
function start(ids, title, deckId = null, shuffled = false) {
  session = {ids, title, deckId, shuffled, index: 0, reveal: false, mode: 'card', answer: null, options: []};
  go('session');
}

function startDeck(deckId, shuffled = false) {
  const ids = deckWords(deckId).map(word => word.i);
  start(shuffled ? shuffle(ids) : ids, decks[deckId], deckId, shuffled);
}

function startRandomDeck() {
  const previous = decks.length > 1 ? lastRandomDeck : -1;
  const choices = Array.from(decks.keys()).filter(id => id !== previous);
  lastRandomDeck = choices[Math.floor(Math.random() * choices.length)];
  startDeck(lastRandomDeck, true);
}
function showSession() {
const s = session;
const w = words[s.ids[s.index]];
const isDeck = s.deckId !== null;
const back = btn('Back to studio', 'go:studio', 'link');
if (!w) {
  app.innerHTML = back + panel('Session complete', `You reviewed ${s.ids.length} ${s.ids.length === 1 ? 'word' : 'words'} in ${clean(s.title)}.`) +
    (isDeck ? `<div class="actions">${randomDeckButton()}${btn('Choose a deck', 'go:decks')}</div>` : btn('Choose a deck', 'go:studio', 'primary'));
  return;
}
const isQuiz = s.mode === 'quiz';
const nextButton = btn(s.index === s.ids.length - 1 ? 'Finish deck' : 'Next word', 'next', 'primary');
const options = isQuiz ? s.options.map(i => {
  const answered = s.answer !== null;
  const result = !answered ? '' : i === w.i ? 'right' : i === s.answer ? 'wrong' : '';
  return `<button ${answered ? 'disabled' : ''} class="option ${result}" data-act="answer:${i}">${clean(words[i].word)}</button>`;
}).join('') : '';
const quiz = `<blockquote>${clean(w.example)}</blockquote>${options}${s.answer !== null
  ? `<p role="status"><b>${s.answer === w.i ? 'Correct.' : 'The answer is ' + clean(w.word.toLowerCase()) + '.'}</b> ${clean(w.def)}</p>${mnemonic(w)}${isDeck ? nextButton : btn('Continue', 'next', 'primary')}` : ''}`;
const flashcard = `<h2 class="big">${clean(w.word)}</h2><span class="pos">${clean(w.pos)}</span>${mnemonic(w,s.reveal)}
  ${s.reveal ? `<p>${clean(w.def)}</p><blockquote>${clean(sentence(w))}</blockquote>` : ''}
  <div class="actions">${s.reveal ? btn('Practice sentence','quiz','primary') : btn('Reveal meaning','reveal','primary')}${saveButton(w)}${isDeck ? '' : btn('Skip word','next','link')}</div>`;
const shuffleButton = isDeck && s.index === 0 && !isQuiz ? btn('Shuffle this deck', 'shuffledeck') : '';
const position = `Word ${s.index + 1} of ${s.ids.length}${s.shuffled ? ' · Shuffled' : ''}`;
app.innerHTML = back + panel(clean(s.title), position) +
  (isDeck && (!isQuiz || s.answer === null) ? `<div class="actions">${nextButton}${shuffleButton}</div>` : '') +
  `<article class="card"><span class="meta">${isQuiz ? 'Sentence practice' : 'Flashcard'}</span>${isQuiz ? quiz : flashcard}</article>`;
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(!b)return;let [act,v]=b.dataset.act.split(':'),i=Number(v),s=session;
if (act === 'randomdeck') { startRandomDeck(); return; }
if (act === 'shuffledeck' && s?.deckId != null && s.index === 0 && s.mode === 'card') {
  startDeck(s.deckId, true);
  return;
}
if (act === 'wordstep') { if (!b.disabled) moveWord(i); return; }
if (act === 'wordback') {
  const view = openWord();
  if (!view) return;
  query = view.term;
  const index = matchingWords(view.source, query).indexOf(view.word);
  bankPage = Math.max(0, Math.floor(index / wordsPerPage));
  go(view.source || 'bank');
  return;
}
if(act==='go'){if(v==='review'||(v==='bank'&&!location.hash.startsWith('#word/'))){bankPage=0;query=''}go(v);return}if(act==='deckpage'||act==='bankpage'){if(b.disabled)return;if(act==='deckpage')deckPage=i;else bankPage=i;render();window.scrollTo(0,0);return}if(act==='deck'){startDeck(i);return}if(act==='practice'){start([...state.saved],'Saved words');return}if(act==='single'){start([i],words[i].word);return}if(act==='save'){state.saved=state.saved.includes(i)?state.saved.filter(n=>n!==i):[...state.saved,i];persist();render();return}
if(!s)return;let w=words[s.ids[s.index]];if(act==='reveal')s.reveal=true;if(act==='quiz'){s.mode='quiz';const choices=shuffle(words.filter(x=>x.i!==w.i));const peers=choices.filter(x=>x.pos===w.pos);s.options=shuffle([w.i,...[...peers,...choices.filter(x=>x.pos!==w.pos)].slice(0,3).map(x=>x.i)])}if(act==='answer'){if(s.answer!==null)return;s.answer=i;if(i===w.i&&!state.known.includes(i))state.known.push(i);if(i!==w.i){state.known=state.known.filter(n=>n!==w.i);if(!state.saved.includes(w.i))state.saved.push(w.i)}persist()}if(act==='next'){window.scrollTo(0,0);s.index++;s.mode='card';s.reveal=false;s.answer=null}showSession()});
document.addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey ||
      e.shiftKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (moveWord(e.key === 'ArrowRight' ? 1 : -1)) e.preventDefault();
});

let touchStart;
app.addEventListener('pointerdown', e => {
  touchStart = e.pointerType === 'touch' && e.isPrimary &&
    e.target.closest('.word-view') && !e.target.closest('button, a')
    ? {x: e.clientX, y: e.clientY, id: e.pointerId}
    : null;
});
app.addEventListener('pointercancel', () => { touchStart = null; });
app.addEventListener('pointerup', e => {
  if (!touchStart || e.pointerId !== touchStart.id) return;
  const dx = e.clientX - touchStart.x;
  const dy = e.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) >= 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) moveWord(dx < 0 ? 1 : -1);
});
window.addEventListener('hashchange',render);render();
