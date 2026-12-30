// 三格共用的词项表、两条前提和两端的关系。各节决定词项的顺序与每步画什么。
function termScene(section, title, existing) {
  'use strict';
  const figure = existing || document.createElement('figure');
  figure.classList.add('termCase');
  if (!existing) {
    figure.innerHTML = `<figcaption><span>编辑图示 · ${title}</span></figcaption>`;
    section.append(figure);
  }
  const counter = document.createElement('span');
  figure.querySelector('figcaption').append(counter);
  const scene = document.createElement('div');
  scene.className = 'animalScene';
  scene.innerHTML = `<div class="animalTerms"></div><div class="animalExamples" inert></div>
    <div class="animalReading" aria-live="polite" aria-atomic="true">${['大前提','小前提','考察两端'].map(label=>`<div><small>${label}</small><span></span></div>`).join('')}</div>`;
  const [terms,ranges,reading] = scene.children;
  const note = document.createElement('div');
  note.className = 'animalNote';
  figure.append(scene,note);
  return {figure, counter, terms, ranges, reading, rows:[...reading.children], note};
}

function animateTerms(terms, reading) {
  'use strict';
  const starts = [...terms.querySelectorAll('b:last-child')].map(el=>el.getBoundingClientRect());
  reading.querySelectorAll('b').forEach((term,n)=>{
    const from = starts[term.dataset.term], to = term.getBoundingClientRect();
    term.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px)`},{transform:'none'}],
      {duration:460,delay:Math.floor(n/2)*170,easing:'ease-in-out',fill:'backwards'});
  });
}
