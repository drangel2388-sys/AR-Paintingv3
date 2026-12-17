(() => {
  const reel = document.querySelector('.reel');
  if (!reel) return;
  const track = reel.querySelector('.reel-track');
  const originals = [...track.children];
  const count = originals.length;
  if (count < 2) return;
  let index = 0, pending = 0, moving = false;
  const wrap = i => (i % count + count) % count;
  function slide(i) {
    const node = originals[wrap(i)].cloneNode(true);
    node.tabIndex = -1;
    node.setAttribute('aria-hidden','true');
    node.querySelector('img').draggable = false;
    return node;
  }
  // Keep two extra slides offscreen so wrapping never reverses direction.
  track.replaceChildren(...[-2,-1,0,1,2].map(slide));
  reel.classList.add('ready');
  const status = document.createElement('span');
  status.className = 'reel-status';
  status.setAttribute('aria-live','polite');
  reel.append(status);
  function center(pos) {
    const step = getComputedStyle(reel).getPropertyValue('--step').trim();
    track.style.transform = 'translate3d(calc(50% - ' + ((pos + .5) * parseFloat(step)) + '%),0,0)';
    for (const [i,node] of [...track.children].entries()) {
      node.classList.toggle('current', i === pos);
      node.tabIndex = i === pos ? 0 : -1;
      node.setAttribute('aria-hidden', String(i !== pos));
    }
  }
  function reset() {
    track.style.transition = 'none';
    center(2);
    status.textContent = track.children[2].firstChild.alt;
  }
  reset();
  new ResizeObserver(() => { if (!moving) reset(); }).observe(reel);
  function advance() {
    if (moving || !pending) return;
    moving = true;
    const dir = Math.sign(pending);
    pending -= dir;
    const focused = track.contains(document.activeElement);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.style.transition = reduced ? 'none' : 'transform 460ms cubic-bezier(.22,.65,.3,1)';
    center(2 + dir);
    const finish = () => {
      index = wrap(index + dir);
      if (dir > 0) {
        track.firstElementChild.remove();
        track.append(slide(index + 2));
      } else {
        track.lastElementChild.remove();
        track.prepend(slide(index - 2));
      }
      reset();
      if (focused && track.contains(document.activeElement)) track.children[2].focus({preventScroll:true});
      moving = false;
      if (pending) { void track.offsetWidth; advance(); }
    };
    const motion = track.getAnimations?.().find(a => a.transitionProperty === 'transform');
    if (motion) motion.finished.then(finish,finish);
    else finish();
  }
  function move(dir) {
    pending = Math.max(-3,Math.min(3,pending + dir));
    advance();
  }
  for (const dir of [-1,1]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', dir < 0 ? 'Previous photo' : 'Next photo');
    button.onclick = () => move(dir);
    reel.append(button);
  }
  reel.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    move(e.key === 'ArrowLeft' ? -1 : 1);
  });
  let start, swipe = false;
  track.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
    swipe = false;
  }, {passive:true});
  track.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(35,Math.abs(dy)*1.3)) {
      swipe = true;
      setTimeout(() => { swipe = false; }, 400);
      move(dx < 0 ? 1 : -1);
    }
  }, {passive:true});
  track.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link) return;
    if (swipe || moving) { e.preventDefault(); swipe = false; return; }
    const offset = [...track.children].indexOf(link) - 2;
    if (offset) { e.preventDefault(); move(Math.sign(offset)); }
  });
})();