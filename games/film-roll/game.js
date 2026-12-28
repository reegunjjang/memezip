'use strict';
const films = [
  ['젖은 운동화','비가 그친 골목에서 생긴 일.', ['운동화 끈을 묶고 현관을 나선다.','웅덩이를 밟아 신발에 물이 찬다.','집으로 돌아와 양말을 벗는다.','현관에 젖은 운동화를 말려 둔다.']],
  ['사라진 열쇠','잃어버린 열쇠의 행방을 따라가세요.', ['빨간 열쇠고리를 주머니에 넣는다.','주머니가 찢어져 열쇠가 화단에 떨어진다.','빈 주머니를 뒤져 보고 화단으로 돌아온다.','나뭇잎 사이에서 빨간 열쇠고리를 건진다.']],
  ['뒤집힌 부침개','프라이팬의 반죽이 접시에 오르기까지.', ['프라이팬에 반죽을 둥글게 편다.','가장자리가 익자 뒤집개를 반죽 아래에 넣는다.','부침개를 뒤집어 반대쪽을 익힌다.','노릇한 부침개를 접시에 옮긴다.']],
  ['종이배의 구조','골목 물길을 타고 떠난 작은 배.', ['색종이를 접어 배를 만든다.','종이배를 빗물 위에 띄운다.','떠내려가던 배가 배수구 앞 낙엽에 걸린다.','낙엽에 멈춘 배를 건져 책상 위에 올린다.']],
  ['불 꺼진 상영관','상영관에서 손전등이 필요해진 까닭.', ['상영 중 갑자기 화면과 조명이 꺼진다.','주머니에서 손전등을 꺼내 불을 켠다.','손전등으로 바닥을 비추며 출구에 닿는다.','출구 밖에서 손전등을 끄고 일행을 기다린다.']]
];
const game = createGame({key:'film-roll',title:'영화 필름 뒤섞인 장면 순서 추리',certificate:'필름 편집 인증서',accent:'#ffca77',dark:'#1e1922',light:'#fff6e8'});
const { $ } = game;
let round = 0;
let order = [];
let selected = [];
let locked = false;
const results = [];

function shuffleFrames() {
  const frames = [0,1,2,3];
  for (let index = frames.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [frames[index], frames[swap]] = [frames[swap], frames[index]];
  }
  if (frames.every((frame, index) => frame === index)) frames.push(frames.shift());
  return frames;
}

function refresh() {
  [...$('timeline').children].forEach((slot, index) => {
    const choice = selected[index];
    slot.textContent = choice === undefined ? '·' : '장면 ' + (choice + 1);
    slot.classList.toggle('filled', choice !== undefined);
  });
  [...$('scenes').children].forEach((button, index) => {
    button.disabled = locked || selected.includes(index);
  });
  $('undo').disabled = !selected.length;
  $('check').disabled = selected.length !== 4;
}

function showRound(focus = false) {
  locked = false;
  selected = [];
  order = shuffleFrames();
  const [title, clue, frames] = films[round];
  $('round-title').textContent = title;
  $('clue').textContent = clue;
  $('progress').textContent = '필름 ' + (round + 1) + ' / ' + films.length;
  $('timeline').replaceChildren(...order.map(() => document.createElement('li')));
  $('scenes').replaceChildren(...order.map((frame, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene';
    const number = document.createElement('b');
    number.textContent = String(index + 1);
    button.append(number, frames[frame]);
    button.addEventListener('click', () => select(index));
    return button;
  }));
  $('feedback').textContent = '';
  $('next').hidden = true;
  $('undo').hidden = $('check').hidden = false;
  refresh();
  if (focus) $('round-title').focus();
}

function select(index) {
  if (locked || selected.includes(index) || $('play').hidden) return;
  selected.push(index);
  refresh();
  game.tone('tap');
}

function undo() {
  if (locked || !selected.length) return;
  const removed = selected.pop();
  refresh();
  $('scenes').children[removed].focus();
  game.tone('shift');
}

function check() {
  if (locked || selected.length !== 4) return;
  locked = true;
  const correct = selected.every((choice, index) => order[choice] === index);
  results.push(correct);
  const expected = [0,1,2,3].map((frame) => order.indexOf(frame) + 1).join(' → ');
  $('feedback').textContent = correct ? '정답! ' + expected : '아쉬워요. 정답은 ' + expected + ' 순서예요.';
  refresh();
  $('undo').hidden = $('check').hidden = true;
  $('next').textContent = round === films.length - 1 ? '결과 보기' : '다음 필름';
  $('next').hidden = false;
  $('next').focus();
  game.tone(correct ? 'good' : 'bad');
}

function summary() {
  const count = results.filter(Boolean).length;
  return { grade: count === 5 ? '필름 편집 장인' : count >= 3 ? '단편 편집자' : '편집실 신입',
    scoreText: count + ' / 5편 완성', lines: films.map(([title], index) => title + ' · ' + (results[index] ? '완성' : '오답')) };
}

function advance() {
  if (!locked || $('play').hidden) return;
  round++;
  if (round < films.length) { showRound(true); return; }
  const result = summary();
  game.record(results.filter(Boolean).length);
  $('play').hidden = true;
  $('result').hidden = false;
  $('score').textContent = result.scoreText;
  $('result-copy').textContent = result.grade;
  $('result-title').focus();
}

$('undo').addEventListener('click', undo);
$('check').addEventListener('click', check);
$('next').addEventListener('click', advance);
$('download').addEventListener('click', () => game.download(summary()));
$('restart').addEventListener('click', () => {
  round = 0;
  results.length = 0;
  $('play').hidden = false;
  $('result').hidden = true;
  showRound(true);
});
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || $('play').hidden) return;
  if (['1','2','3','4'].includes(event.key)) select(Number(event.key) - 1);
  else if (event.key === 'Backspace') { event.preventDefault(); undo(); }
  else if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
    if (locked) advance();
    else check();
  }
});
showRound();
