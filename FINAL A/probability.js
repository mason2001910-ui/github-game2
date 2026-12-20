const outcomes = ['勝', '負', '和'];
const colors = ['#138451', '#b42318', '#a36a00'];
let level = 1;
let selected = 'all';
let combinations = [];

function getPaths(depth) {
  if (depth === 0) return [[]];
  return getPaths(depth - 1).flatMap(path => outcomes.map(outcome => [...path, outcome]));
}
function counts(path) {
  return outcomes.map(outcome => path.filter(item => item === outcome).length);
}
function getCombinations(depth) {
  const result = [];
  for (let wins = depth; wins >= 0; wins--) {
    for (let losses = depth - wins; losses >= 0; losses--) {
      const values = [wins, losses, depth - wins - losses];
      const label = values.map((n, i) => n ? n + ' ' + outcomes[i] : '').filter(Boolean).join(' ');
      result.push({ values, label });
    }
  }
  return result;
}
function matches(path) {
  if (selected === 'all') return true;
  return counts(path).every((n, i) => n === combinations[Number(selected)].values[i]);
}
function renderChoices() {
  combinations = getCombinations(level);
  const choices = document.querySelector('#choices');
  choices.replaceChildren();
  const entries = [{ label: '全部路徑' }, ...combinations];
  entries.forEach((entry, index) => {
    const key = index === 0 ? 'all' : String(index - 1);
    const button = document.createElement('button');
    button.textContent = entry.label;
    button.dataset.choice = key;
    button.addEventListener('click', () => { selected = key; renderTree(); });
    choices.append(button);
  });
}
function renderTree() {
  document.querySelectorAll('[data-level]').forEach(button =>
    button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level)));
  document.querySelectorAll('[data-choice]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.choice === selected)));
  const leaves = getPaths(level);
  const matching = leaves.filter(matches);
  const prefixes = new Set(matching.flatMap(path =>
    Array.from({length: path.length + 1}, (_, n) => path.slice(0, n).join(''))));
  const height = Math.max(210, leaves.length * 27 + 52);
  const width = 900;
  const x = depth => 52 + depth * 236;
  const leafY = index => 30 + (index + 0.5) * (height - 48) / leaves.length;
  const nodes = [];
  function visit(path, first, size) {
    const depth = path.length;
    const y = (leafY(first) + leafY(first + size - 1)) / 2;
    const node = {path, depth, x: x(depth), y, lit: prefixes.has(path.join(''))};
    nodes.push(node);
    if (depth < level) {
      const childSize = size / 3;
      outcomes.forEach((outcome, i) => visit([...path, outcome], first + i * childSize, childSize));
    }
  }
  visit([], 0, leaves.length);
  let edges = '', dots = '', headings = '';
  for (let d = 0; d <= level; d++) {
    headings += '<text x="' + x(d) + '" y="19" text-anchor="middle" fill="#476781" font-size="15">' +
      (d === 0 ? '開始' : '第 ' + d + ' 局') + '</text>';
  }
  nodes.forEach(node => {
    const { path, depth, x: nx, y, lit } = node;
    const outcome = path[depth - 1];
    const color = colors[outcomes.indexOf(outcome)] || '#1769aa';
    if (depth > 0) {
      const parent = nodes.find(n => n.path.join('') === path.slice(0, -1).join(''));
      edges += '<path d="M ' + parent.x + ' ' + parent.y + ' C ' +
        (parent.x + 95) + ' ' + parent.y + ', ' + (nx - 95) + ' ' + y + ', ' + nx + ' ' + y +
        '" fill="none" stroke="' + (lit ? color : '#cbdbe6') + '" stroke-width="' + (lit ? 3.5 : 1.3) + '"/>';
    }
    const label = depth === 0 ? '開始' : depth === level ? path.join(' · ') : outcome;
    dots += '<circle cx="' + nx + '" cy="' + y + '" r="' + (lit ? 6 : 4) +
      '" fill="' + (lit ? color : '#d6e3ec') + '"/><text x="' + (nx + 10) + '" y="' + (y + 5) +
      '" font-size="14" font-weight="' + (lit ? 700 : 400) + '" fill="' +
      (lit ? '#18364e' : '#8297a7') + '">' + label + '</text>';
  });
  document.querySelector('#treeView').innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="猜拳分支樹狀圖" viewBox="0 0 ' +
    width + ' ' + height + '">' + headings + edges + dots + '</svg>';
  const label = selected === 'all' ? '全部路徑' : combinations[Number(selected)].label;
  document.querySelector('#treeInfo').textContent = label + '　符合 ' + matching.length +
    ' / ' + leaves.length + ' 條，機率 ' + matching.length + '/' + leaves.length +
    '（' + (100 * matching.length / leaves.length).toFixed(1) + '%）。';
}
document.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => {
  level = Number(button.dataset.level);
  selected = 'all';
  renderChoices();
  renderTree();
}));
renderChoices();
renderTree();

let cupCounts = [0, 0, 0];
function cupRoll(n) {
  let finalFaces = [0, 0];
  for (let i = 0; i < n; i++) {
    finalFaces = [Math.floor(Math.random() * 2), Math.floor(Math.random() * 2)];
    const draw = finalFaces[0] * 2 + finalFaces[1];
    cupCounts[draw === 0 ? 1 : draw === 3 ? 2 : 0]++;
  }
  cupDraw();
  animateCups(finalFaces);
}
function animateCups(faces) {
  faces.forEach((face, i) => {
    const cup = document.querySelector(i === 0 ? '#cupOne' : '#cupTwo');
    cup.getAnimations().forEach(animation => animation.cancel());
    const endAngle = face ? 180 : 0;
    cup.animate([
      {transform:'translateY(0) rotateX('+endAngle+'deg)'},
      {transform:'translateY(-42px) rotateX('+(endAngle + 390)+'deg)',offset:.55},
      {transform:'translateY(0) rotateX('+(endAngle + 720)+'deg)'}
    ], {duration:760,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish = () => {
      cup.style.transform = 'rotateX(' + endAngle + 'deg)';
    };
  });
}
function cupReset() {
  cupCounts = [0, 0, 0];
  document.querySelectorAll('.cup-piece').forEach(cup => {
    cup.getAnimations().forEach(animation => animation.cancel());
    cup.style.transform = 'rotateX(0deg)';
  });
  cupDraw();
}
function cupDraw() {
  document.querySelector('#cupInfo').textContent = '累積 ' + cupCounts.reduce((a,b) => a+b, 0) +
    ' 次，聖筊 ' + cupCounts[0] + '、笑筊 ' + cupCounts[1] + '、陰筊 ' + cupCounts[2];
  bars('#cupBars', cupCounts, ['聖筊','笑筊','陰筊']);
}
function bars(id, values, labels) {
  const max = Math.max(1, ...values);
  document.querySelector(id).innerHTML = values.map((n,i) =>
    '<div class="bar" style="height:' + Math.max(3, n / max * 120) +
    'px" title="' + labels[i] + '：' + n + ' 次"><small>' + labels[i] + '</small></div>').join('');
}
function cardUpdate() {
  const input = document.querySelector('#leftN');
  const n = Number(input.value);
  if (!Number.isInteger(n) || n < 1 || n > 51) {
    document.querySelector('#cardInfo').textContent = '請輸入 1 到 51 的整數。';
    return;
  }
  document.querySelector('#leftCount').textContent = n + ' 張';
  document.querySelector('#rightCount').textContent = (52 - n) + ' 張';
  document.querySelector('#cardInfo').textContent = '紅心 A 在左堆的機率 ' + n + '/52（' +
    (100 * n / 52).toFixed(1) + '%），在右堆的機率 ' + (52 - n) + '/52（' +
    (100 * (52 - n) / 52).toFixed(1) + '%）。';
  document.querySelector('#leftAce').classList.remove('show');
  document.querySelector('#rightAce').classList.remove('show');
}
async function dealCards() {
  const input = document.querySelector('#leftN');
  const n = Number(input.value);
  if (!Number.isInteger(n) || n < 1 || n > 51) {
    cardUpdate();
    return;
  }
  const button = document.querySelector('#dealButton');
  const table = document.querySelector('#dealTable');
  const status = document.querySelector('#dealStatus');
  const leftAce = document.querySelector('#leftAce');
  const rightAce = document.querySelector('#rightAce');
  const leftPile = table.querySelector('.pile-area');
  const rightPile = table.querySelectorAll('.pile-area')[1];
  leftAce.classList.remove('show');
  rightAce.classList.remove('show');
  button.disabled = true;
  table.classList.add('is-dealing');
  status.textContent = '正在洗牌並發牌……';
  const tableBox = table.getBoundingClientRect();
  const startX = tableBox.width / 2;
  const startY = tableBox.height * .44;
  const targets = [leftPile, rightPile].map(pile => {
    const box = pile.getBoundingClientRect();
    return { x: box.left - tableBox.left + box.width / 2,
      y: box.top - tableBox.top + box.height * .43 };
  });
  const motions = Array.from({length:14}, async (_, i) => {
    await new Promise(resolve => setTimeout(resolve, i * 65));
    const side = Math.random() < n / 52 ? 0 : 1;
    const card = document.createElement('span');
    card.className = 'moving-card';
    card.setAttribute('aria-hidden', 'true');
    table.append(card);
    const dx = targets[side].x - startX;
    const dy = targets[side].y - startY;
    const motion = card.animate([
      {transform:'translate(-50%,-50%) rotate(0deg) scale(1)',opacity:1},
      {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) rotate('+
        (side ? 150 : -150)+'deg) scale(.7)',opacity:.15}
    ], {duration:440,easing:'cubic-bezier(.2,.65,.35,1)'});
    await motion.finished;
    card.remove();
  });
  await Promise.all(motions);
  const aceInLeft = Math.floor(Math.random() * 52) < n;
  const acePile = aceInLeft ? leftAce : rightAce;
  acePile.classList.add('show');
  status.textContent = '分堆完成，翻開紅心 A。它在' + (aceInLeft ? '左' : '右') + '堆。';
  table.classList.remove('is-dealing');
  button.disabled = false;
}
function play(me) {
  const hands = ['剪刀','石頭','布'];
  const bot = hands[Math.floor(Math.random()*3)];
  const beats = {'剪刀':'布','石頭':'剪刀','布':'石頭'};
  const symbols = {'剪刀':'✌️','石頭':'✊','布':'✋'};
  const result = me === bot ? '平手' : beats[me] === bot ? '你贏了' : '你輸了';
  const info = document.querySelector('#playInfo');
  document.querySelector('#playerHand').textContent = symbols[me];
  document.querySelector('#computerHand').textContent = symbols[bot];
  ['#playerHand','#computerHand'].forEach(selector => {
    const hand = document.querySelector(selector);
    hand.classList.remove('revealed');
    void hand.offsetWidth;
    hand.classList.add('revealed');
  });
  info.textContent = '你出' + me + '，電腦出' + bot + '，' + result;
  info.className = 'result outcome-' + (result === '平手' ? 'tie' : result === '你贏了' ? 'win' : 'lose');
}
let diceCounts = Array(11).fill(0);
function diceRoll(n) {
  for (let i = 0; i < n; i++) diceCounts[Math.floor(Math.random()*6)+Math.floor(Math.random()*6)]++;
  diceDraw();
}
function diceReset() { diceCounts = Array(11).fill(0); diceDraw(); }
let diceHighlightTimers = [];
function clearDiceSumHighlight() {
  diceHighlightTimers.forEach(timer => clearTimeout(timer));
  diceHighlightTimers = [];
  document.querySelectorAll('#diceSumChoices [data-dice-sum]').forEach(button => button.setAttribute('aria-pressed', 'false'));
  document.querySelectorAll('.dice-matrix td').forEach(cell => {
    cell.classList.remove('lit', 'muted');
    cell.classList.toggle('sum7', Number(cell.querySelector('small').textContent.replace('和', '')) === 7);
  });
  document.querySelector('#diceSumInfo').textContent = '選擇 2 到 12，查看對應組合。';
}
function showDiceSum(sum) {
  diceHighlightTimers.forEach(timer => clearTimeout(timer));
  diceHighlightTimers = [];
  document.querySelectorAll('#diceSumChoices [data-dice-sum]').forEach(button =>
    button.setAttribute('aria-pressed', String(Number(button.dataset.diceSum) === sum)));
  const cells = Array.from(document.querySelectorAll('.dice-matrix td'));
  const matches = [];
  cells.forEach(cell => {
    const cellSum = Number(cell.querySelector('small').textContent.replace('和', ''));
    cell.classList.remove('lit', 'sum7');
    cell.classList.toggle('muted', cellSum !== sum);
    if (cellSum === sum) matches.push(cell);
  });
  document.querySelector('#diceSumInfo').textContent =
    '點數和 ' + sum + ' 有 ' + matches.length + ' 種組合，機率 ' + matches.length + '/36。';
  matches.forEach((cell, index) => {
    diceHighlightTimers.push(setTimeout(() => cell.classList.add('lit'), index * 100));
  });
}
document.querySelectorAll('#diceSumChoices [data-dice-sum]').forEach(button =>
  button.addEventListener('click', () => showDiceSum(Number(button.dataset.diceSum))));
document.querySelector('#clearDiceSum').addEventListener('click', clearDiceSumHighlight);
function diceDraw() {
  document.querySelector('#diceInfo').textContent = '累積 ' + diceCounts.reduce((a,b)=>a+b,0) + ' 次，和為 7 共 ' + diceCounts[5] + ' 次。';
  bars('#diceBars', diceCounts, Array.from({length:11},(_,i)=>i+2));
}
function shuffled(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function makeQuiz(question, correct, wrong) {
  const options = [{text:correct, correct:true}];
  for (const text of wrong) {
    if (text !== correct && !options.some(option => option.text === text) && options.length < 3)
      options.push({text, correct:false});
  }
  const backups = ['以上皆非', '無法判斷', '其他答案'];
  for (const text of backups) {
    if (options.length < 3 && !options.some(option => option.text === text))
      options.push({text, correct:false});
  }
  return {question, options:shuffled(options)};
}
const quizGenerators = [
  () => makeQuiz('公平骰子擲出大於 4 的點數，機率是多少？','2/6＝1/3',['1/6','3/6＝1/2']),
  () => makeQuiz('在兩個筊杯正反面等可能的簡化模型中，' + ['笑筊','陰筊'][Math.floor(Math.random()*2)] + '的機率是多少？','1/4',['1/2','3/4']),
  () => { const n=[10,13,17,20,26,31][Math.floor(Math.random()*6)]; return makeQuiz('紅心 A 隨機分到 '+n+' 張的左堆，機率是多少？',n+'/52',[(52-n)+'/52','1/2']); },
  () => { const n=2+Math.floor(Math.random()*3); return makeQuiz('公平猜拳連續 '+n+' 局都贏的機率是多少？','1/'+(3**n),['1/'+(3**(n-1)),n+'/'+(3**n)]); },
  () => { const sum=2+Math.floor(Math.random()*11); const ways=[1,2,3,4,5,6,5,4,3,2,1][sum-2]; return makeQuiz('擲兩顆骰子，點數和恰好是 '+sum+' 的機率是多少？',ways+'/36',[(ways+1)+'/36',Math.max(1,ways-1)+'/36']); },
  () => { const min=8+Math.floor(Math.random()*3); let ways=0; for(let a=1;a<=6;a++) for(let b=1;b<=6;b++) if(a+b>=min) ways++; return makeQuiz('擲兩顆骰子，點數和至少是 '+min+' 的機率是多少？',ways+'/36',[(36-ways)+'/36',(ways-1)+'/36']); },
  () => makeQuiz('擲兩顆骰子，至少有一顆是 6 的機率是多少？','11/36',['1/6','1/36']),
  () => { const n=[8,15,19,24,29,36][Math.floor(Math.random()*6)]; return makeQuiz('牌堆分成 '+n+' 張與 '+(52-n)+' 張，紅心 A 在較大的牌堆機率是多少？',(52-n)+'/52',[n+'/52','1/2']); },
  () => makeQuiz('連續擲筊兩次，每次兩個筊杯都平面的機率是多少？','1/16',['1/4','1/8']),
  () => makeQuiz('猜拳三局中，恰好兩勝一負且沒有平手，機率是多少？','3/27＝1/9',['1/27','6/27＝2/9']),
  () => makeQuiz('擲兩顆骰子，點數和為 7 或 11 的機率是多少？','8/36＝2/9',['6/36＝1/6','2/36＝1/18']),
  () => makeQuiz('兩顆骰子各有 6 個面，等可能的有序結果共有幾種？','6×6＝36',['6+6＝12','6×2＝12'])
];
let quizzes = [];
function renderQuiz() {
  quizzes = shuffled(quizGenerators).slice(0, 5).map(generate => generate());
  document.querySelector('#quizItems').innerHTML = quizzes.map((q,i) =>
    '<fieldset><legend>' + (i+1) + '. ' + q.question + '</legend>' +
    q.options.map((option,j) => '<label style="display:block"><input type="radio" name="quiz' + i + '" value="' + j + '"> ' + option.text + '</label>').join('') +
    '<button type="button" onclick="checkAnswer(' + i + ')">檢查</button><span id="answer' + i + '" aria-live="polite"></span></fieldset>').join('');
}
function checkAnswer(i) {
  const answer = document.querySelector('input[name="quiz' + i + '"]:checked');
  document.querySelector('#answer' + i).textContent = !answer ? ' 請先選答案。' :
    quizzes[i].options[Number(answer.value)].correct ? ' 答對了！' : ' 再想一想。';
}
document.querySelector('#refreshQuiz').addEventListener('click', renderQuiz);
renderQuiz();document.querySelector('#leftN').addEventListener('input', () => cardUpdate());
cupDraw();
cardUpdate();
diceDraw();
