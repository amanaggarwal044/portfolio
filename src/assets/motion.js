import { SHAPES, createObject } from './shapes.js';

// Scroll scenes and letter effects. Without this file, or with reduced motion
// turned on, the page is a plain static layout.
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const span = (p, from, to) => clamp((p - from) / (to - from));
const ease = (t) => t * t * (3 - 2 * t);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const pointer = { x: -9999, y: -9999 };
const updates = []; // each returns true while it still has something to animate
let running = false;
let paused = localStorage.getItem('motion') === 'paused';
let time = 0; // seconds of movement so far; stops while paused
let before = 0;
let revealed = false; // true once the hero zoom has finished

function wake() {
  if (running) return;
  running = true;
  before = performance.now();
  requestAnimationFrame(frame);
}

function frame(now) {
  if (!paused) time += Math.min(now - before, 50) / 1000;
  before = now;
  let busy = false;
  for (const update of updates) busy = update(now) || busy;
  if (busy) requestAnimationFrame(frame);
  else running = false;
}

// Follows a scroll position with a little lag, so wheel steps look smooth.
function follow(target) {
  let value = null;
  return () => {
    const goal = target();
    value = value === null ? goal : value + (goal - value) * 0.16;
    if (Math.abs(goal - value) < 0.0004) value = goal;
    return [value, value !== goal];
  };
}

// How far a pinned scene has been scrolled, from 0 to 1.
const pinned = (el) => () => {
  const box = el.getBoundingClientRect();
  return clamp(-box.top / (box.height - innerHeight));
};

const onScreen = (el) => {
  const box = el.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight;
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const CORAL = rgb('#ff8a66');
const MINT = rgb('#8fe3b6');
const LILAC = rgb('#c8adff');
const VIOLET = rgb('#7b3fd1');
const RED = rgb('#e2402f');
const TEAL = rgb('#128a78');

// The pointer from -1 to 1, eased, for turning the 3D objects.
const aim = { x: 0, y: 0 };
function follower() {
  const away = pointer.x < 0;
  const x = away ? Math.sin(time * 0.7) * 0.5 : (pointer.x / innerWidth) * 2 - 1;
  const y = away ? Math.cos(time * 0.5) * 0.4 : 1 - (pointer.y / innerHeight) * 2;
  aim.x += (x - aim.x) * 0.06;
  aim.y += (y - aim.y) * 0.06;
}

// Splits a heading into letters whose weight thins out around the pointer.
function letters(el) {
  const label = document.createElement('span');
  label.className = 'visually-hidden';
  label.textContent = el.textContent;
  const lines = el.children.length ? [...el.children] : [el];
  const list = [];
  for (const line of lines) {
    const chars = [...line.textContent];
    line.textContent = '';
    const holder = document.createElement('span');
    holder.setAttribute('aria-hidden', 'true');
    for (const char of chars) {
      const node = document.createElement('span');
      node.className = 'letter';
      node.textContent = char;
      holder.append(node);
      list.push({ el: node, weight: 800, pull: 0, x: 0, y: 0 });
    }
    line.append(holder);
  }
  el.prepend(label);

  const group = {
    el,
    list,
    size: 0,
    measure() {
      for (const l of list) {
        l.el.style.fontWeight = l.weight = 800;
        l.el.style.transform = '';
      }
      const box = el.getBoundingClientRect();
      group.size = parseFloat(getComputedStyle(el).fontSize);
      for (const l of list) {
        const r = l.el.getBoundingClientRect();
        l.x = r.left + r.width / 2 - box.left;
        l.y = r.top + r.height / 2 - box.top;
      }
    },
    // enter(i) is 0 to 1 per letter; reach scales the pointer effect.
    draw(enter, reach = 1) {
      let busy = false;
      const box = reach > 0 ? el.getBoundingClientRect() : null;
      list.forEach((l, i) => {
        let goal = 0;
        if (box) {
          const d = Math.hypot(pointer.x - box.left - l.x, pointer.y - box.top - l.y);
          goal = clamp(1 - d / (group.size * 1.1)) * reach;
        }
        l.pull += (goal - l.pull) * 0.14;
        if (Math.abs(goal - l.pull) < 0.004) l.pull = goal;
        else busy = true;
        const e = enter(i);
        const wave = Math.max(0, Math.sin(time * 1.6 - i * 0.55)) ** 4 * 0.55 * reach;
        const weight = Math.round(200 + 600 * e * (1 - Math.max(wave, reach > 0 ? l.pull : 0)));
        if (weight !== l.weight) l.el.style.fontWeight = l.weight = weight;
        l.el.style.transform = e < 1 ? `translateY(${(1 - e) * 35}%)` : '';
        l.el.style.opacity = e < 1 ? clamp(e * 2.5) : '';
      });
      return busy;
    },
  };
  return group;
}

// Letters arrive one after another when the page opens.
function entrance(count) {
  let start = null;
  return (now) => {
    start ??= now;
    const t = (now - start) / 1000;
    return { busy: t < 0.9 + count * 0.05, at: (i) => 1 - (1 - clamp((t - i * 0.05) / 0.9)) ** 4 };
  };
}

// The camera flies into the last letter of the name until its colour fills the screen.
function hero(scene) {
  const stage = scene.querySelector('.stage');
  const flood = scene.querySelector('.flood');
  const canvas = scene.querySelector('canvas');
  const object = createObject(canvas);
  const group = letters(scene.querySelector('h1'));
  const enter = entrance(group.list.length);
  const progress = follow(pinned(scene));
  const target = group.list.at(-1);
  let from;
  let to;
  let zoom;

  const measure = () => {
    object?.resize();
    group.el.style.transform = '';
    group.measure();
    const box = group.el.getBoundingClientRect();
    const view = stage.getBoundingClientRect();
    from = { x: box.left - view.left + target.x, y: box.top - view.top + target.y };
    to = { x: view.width / 2, y: view.height / 2 };
    group.el.style.transformOrigin = `${target.x}px ${target.y}px`;
    zoom = Math.max(view.width / (group.size * 0.14), view.height / (group.size * 0.5)) * 1.1;
  };

  const update = (now) => {
    const [p, moving] = progress();
    const intro = enter(now);
    const q = span(p, 0.04, 0.88);
    const scale = Math.exp(ease(q) * Math.log(zoom));
    const drift = (1 - 1 / scale) / (1 - 1 / zoom);
    const busy = group.draw(p > 0.02 ? () => 1 : intro.at, 1 - span(p, 0, 0.04));
    group.el.style.transform =
      q > 0 ? `translate(${(to.x - from.x) * drift}px, ${(to.y - from.y) * drift}px) scale(${scale})` : '';
    flood.style.opacity = span(q, 0.9, 1);
    revealed = q >= 1;
    scene.style.visibility = revealed ? 'hidden' : '';
    const visible = p < 0.6 && onScreen(scene);
    canvas.style.opacity = 1 - span(p, 0.3, 0.6);
    if (visible) {
      const narrow = innerWidth < innerHeight;
      object?.draw(now, { time, mouse: aim, centre: [0, 0], zoom: (narrow ? 1.1 : 1.25) - p, from: SHAPES.blobs, colors: [CORAL, VIOLET] });
    }
    return moving || busy || intro.busy || (visible && !paused);
  };
  return { measure, update };
}

// One headline whose last word keeps changing. The 3D object turns into each word.
function builds(scene) {
  const stage = scene.querySelector('.stage');
  const title = scene.querySelector('h2');
  const source = $$('[data-shape]', title).map((el) => ({ word: el.textContent, shape: SHAPES[el.dataset.shape] ?? 0 }));
  const label = document.createElement('span');
  label.className = 'visually-hidden';
  label.textContent = title.textContent;
  const lead = document.createElement('span');
  lead.setAttribute('aria-hidden', 'true');
  lead.textContent = 'I build';
  const swap = document.createElement('span');
  swap.className = 'swap';
  swap.setAttribute('aria-hidden', 'true');
  const words = source.map(({ word, shape }) => {
    const el = document.createElement('span');
    const chars = [...word].map((char) => {
      const c = document.createElement('span');
      c.className = 'letter';
      c.textContent = char;
      el.append(c);
      return c;
    });
    swap.append(el);
    return { chars, shape };
  });
  title.replaceChildren(label, lead, swap);

  const colors = [[CORAL, RED], [MINT, TEAL], [LILAC, VIOLET]];
  const object = createObject(scene.querySelector('canvas'));
  const progress = follow(pinned(scene));
  const HOLD = 2.6;
  const CHANGE = 0.9;
  let start = 0;

  return {
    measure: () => object?.resize(),
    update(now) {
      const [p, moving] = progress();
      if (!revealed) start = time;
      if (!onScreen(scene)) return moving;
      const age = time - start;
      const arrive = paused ? 1 : 1 - (1 - clamp(age / 1.1)) ** 3;
      const beat = age / HOLD;
      const index = Math.floor(beat) % words.length;
      const next = (index + 1) % words.length;
      const t = span((beat % 1) * HOLD, HOLD - CHANGE, HOLD); // 0 while a word holds, then up to 1
      words.forEach(({ chars }, w) => {
        chars.forEach((c, i) => {
          const wait = (i / chars.length) * 0.6;
          const out = ease(clamp(t * 2.2 - wait));
          const into = ease(clamp(t * 2.2 - 0.6 - wait));
          const shown = w === index ? 1 - out : w === next ? into : 0;
          const away = w === index ? -1 : 1;
          c.style.opacity = shown;
          c.style.fontWeight = Math.round(200 + 600 * shown);
          c.style.transform = shown < 1 ? `translateY(${(1 - shown) * 70 * away}%) rotate(${(1 - shown) * 14 * away}deg)` : '';
        });
      });
      title.style.transform = arrive < 1 ? `translateY(${(1 - arrive) * 60}%)` : '';
      title.style.opacity = arrive;
      stage.dataset.word = (t > 0.5 ? next : index) % 3;
      const a = colors[index % 3];
      const b = colors[next % 3];
      const mix = (k) => a[k].map((v, i) => v + (b[k][i] - v) * ease(t));
      const narrow = innerWidth < innerHeight;
      object?.draw(now, {
        time,
        mouse: aim,
        centre: narrow ? [0, 0.3] : [0.5, 0.2],
        zoom: (narrow ? 1.15 : 1.2) + (1 - arrive) * 6,
        spin: (p - 0.5) + (1 - arrive) * 3,
        from: words[index].shape,
        to: words[next].shape,
        blend: ease(t),
        colors: [mix(0), mix(1)],
      });
      return moving || !paused;
    },
  };
}

const visuals = {
  // Pages drop into a box, the box closes, slides onto a rack and the lamp turns on.
  ship(svg) {
    const part = (name) => $$(`[data-part="${name}"]`, svg);
    const sheets = part('sheet');
    const [load] = part('load');
    const [left] = part('left');
    const [right] = part('right');
    const lamp = svg.querySelector('.lamp');
    return (t) => {
      const cycle = (t / 5.5) % 1;
      const p = cycle / 0.85;
      load.setAttribute('opacity', 1 - span(cycle, 0.94, 1));
      sheets.forEach((s, i) => {
        const t = span(p, i * 0.1, i * 0.1 + 0.28);
        const sink = span(p, 0.45, 0.55) * 14;
        s.setAttribute('transform', `translate(0 ${-250 * (1 - t * t) + sink}) rotate(${(1 - t) * (i - 1) * 25} 100 200)`);
      });
      const open = 1 - ease(span(p, 0.5, 0.62));
      left.setAttribute('transform', `rotate(${-125 * open} 38 190)`);
      right.setAttribute('transform', `rotate(${125 * open} 160 190)`);
      load.setAttribute('transform', `translate(${209 * ease(span(p, 0.64, 0.94))} 0)`);
      lamp.classList.toggle('on', p > 0.95 && cycle < 0.97);
    };
  },
  rings(svg) {
    const rings = $$('[data-part="ring"]', svg);
    return (t) =>
      rings.forEach((r, i) => r.setAttribute('transform', `rotate(${(i % 2 ? -1 : 1) * (90 + t * (80 - i * 11))} 200 150)`));
  },
  dots(svg) {
    const dots = $$('[data-part="dot"]', svg).map((el) => ({ el, d: (+el.getAttribute('cx') + +el.getAttribute('cy')) / 90 }));
    return (t) => dots.forEach(({ el, d }) => el.setAttribute('r', (3 + 14 * Math.sin(t * 1.3 - d) ** 2).toFixed(2)));
  },
};

// A looping 3D carousel: it advances by itself, and can be dragged, clicked or stepped.
function carousel(scene) {
  const track = scene.querySelector('.track');
  const controls = scene.querySelector('.controls');
  const list = $$('.card', scene).map((el) => {
    const svg = el.querySelector('.visual');
    return { el, draw: svg && visuals[svg.dataset.visual]?.(svg) };
  });
  const n = list.length;
  const HOLD = 3.4;
  const enter = follow(() => clamp((innerHeight - scene.getBoundingClientRect().top) / innerHeight));
  let position = 0;
  let goal = 0;
  let changed = 0; // when the carousel last moved
  let drag = null;
  let dragged = false;
  let held = false;

  // Distance from the front, wrapped so the row has no ends.
  const offset = (i) => {
    const o = (((i - position) % n) + n) % n;
    return o > n / 2 ? o - n : o;
  };
  const go = (to) => {
    goal = to;
    changed = time;
    wake();
  };

  controls.hidden = n < 2;
  controls.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (button) go(Math.round(goal) + Number(button.dataset.step));
  });
  scene.addEventListener('pointerover', (e) => { held = e.pointerType !== 'touch' && track.contains(e.target); });
  scene.addEventListener('pointerleave', () => { held = false; changed = time; });
  track.addEventListener('dragstart', (e) => e.preventDefault());
  track.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, from: position, id: e.pointerId };
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) dragged = true;
    if (dragged) go(drag.from - dx / (list[0].el.offsetWidth * 0.8));
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (dragged) {
      const moved = goal - drag.from;
      // A short flick is enough to move one card.
      go(Math.abs(moved) > 0.12 && Math.abs(moved) < 0.5 ? Math.round(drag.from) + Math.sign(moved) : Math.round(goal));
    }
    drag = null;
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  track.addEventListener('click', (e) => {
    const i = list.findIndex((c) => c.el.contains(e.target));
    if (dragged) e.preventDefault();
    else if (i >= 0 && Math.abs(offset(i)) > 0.5) {
      e.preventDefault();
      go(Math.round(position + offset(i)));
    }
    dragged = false;
  });

  return {
    update() {
      const [p, moving] = enter();
      if (!onScreen(scene)) return moving;
      const focused = track.querySelector(':focus-visible') !== null;
      if (drag || held || focused || p < 0.8) changed = time;
      if (n > 1 && time - changed > HOLD) go(Math.round(goal) + 1);
      position += (goal - position) * (drag ? 0.35 : 0.09);
      const settled = Math.abs(goal - position) < 0.001;
      if (settled) position = goal;
      const fan = 0.15 + 0.85 * ease(span(p, 0.35, 1));
      list.forEach((c, i) => {
        const o = offset(i);
        const far = Math.abs(o);
        const front = far < 0.5;
        const tilt = front ? 1 - far * 2 : 0;
        const bob = Math.sin(time * 1.1 + i * 2) * 8;
        c.el.style.transform =
          `translate3d(${o * 80 * fan}%, ${bob + (1 - p) * 120}px, ${-far * 260}px) ` +
          `rotateY(${-o * 38 * fan + aim.x * 9 * tilt}deg) rotateX(${aim.y * 7 * tilt}deg) rotateZ(${o * 5 * (1 - fan)}deg)`;
        c.el.style.zIndex = Math.round(100 - far * 10);
        c.el.style.opacity = clamp((Math.max(n / 2, 1.5) - far) * 4);
        c.el.tabIndex = front ? 0 : -1;
        c.draw?.(time + i);
      });
      return moving || !settled || !paused;
    },
  };
}

// Skills fall into a pile that can be dragged and thrown.
function skills(scene) {
  const items = $$('li', scene);
  let world = null;
  let visible = false;

  const load = () =>
    new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/assets/vendor/matter-0.20.0.min.js';
      script.onload = () => resolve(window.Matter);
      script.onerror = reject;
      document.head.append(script);
    });

  function build(Matter) {
    const { Engine, Bodies, Body, Composite, Constraint } = Matter;
    const engine = Engine.create();
    scene.classList.add('live');
    const { width, height } = scene.getBoundingClientRect();
    const wall = { isStatic: true, friction: 0.6 };
    Composite.add(engine.world, [
      Bodies.rectangle(width / 2, height + 100, width * 3, 200, wall),
      Bodies.rectangle(-100, 0, 200, height * 8, wall),
      Bodies.rectangle(width + 100, 0, 200, height * 8, wall),
    ]);
    let top = 0;
    const pills = items.map((el, i) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const room = Math.max(0, width - w - 20);
      top -= h * 1.15;
      const body = Bodies.rectangle(10 + w / 2 + room * ((i * 0.62) % 1), top, w, h, {
        chamfer: { radius: h / 2 - 1 },
        restitution: 0.35,
        friction: 0.4,
        angle: (i % 2 ? 1 : -1) * 0.18,
      });
      return { el, body, w, h };
    });
    Composite.add(engine.world, pills.map((p) => p.body));

    let grip = null;
    const point = (e) => {
      const box = scene.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    };
    const release = () => {
      if (grip) Composite.remove(engine.world, grip);
      grip = null;
    };
    const control = new AbortController();
    const { signal } = control;
    for (const { el, body } of pills) {
      el.addEventListener('pointerdown', (e) => {
        release();
        const at = point(e);
        grip = Constraint.create({
          pointA: at,
          bodyB: body,
          pointB: { x: at.x - body.position.x, y: at.y - body.position.y },
          length: 0,
          stiffness: 0.12,
          damping: 0.1,
        });
        Composite.add(engine.world, grip);
        el.setPointerCapture(e.pointerId);
      }, { signal });
      el.addEventListener('pointermove', (e) => { if (grip) grip.pointA = point(e); }, { signal });
      for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, release, { signal });
    }

    const draw = () => {
      for (const { el, body, w, h } of pills) {
        // A hard throw can push a pill through a wall; bring it back from above.
        if (body.position.y > height + 200 || body.position.x < -150 || body.position.x > width + 150) {
          Body.setPosition(body, { x: width / 2, y: -h });
          Body.setVelocity(body, { x: 0, y: 0 });
        }
        el.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
      }
    };
    draw();
    return { width, step: (ms) => { Engine.update(engine, ms); draw(); }, stop: () => control.abort() };
  }

  let last = 0;
  let debt = 0;
  function tick(now) {
    if (!visible || !world) return;
    debt = Math.min(debt + now - last, 50);
    last = now;
    for (; debt >= 1000 / 60; debt -= 1000 / 60) world.step(1000 / 60);
    requestAnimationFrame(tick);
  }

  let Matter = null;
  new IntersectionObserver(async ([entry]) => {
    const was = visible;
    visible = entry.isIntersecting && entry.intersectionRatio > 0.3;
    if (!visible || was) return;
    try {
      Matter ??= await load();
    } catch {
      return; // the skills stay as a plain list
    }
    world ??= build(Matter);
    last = performance.now();
    requestAnimationFrame(tick);
  }, { threshold: [0, 0.31] }).observe(scene);

  return {
    measure() {
      if (!world || Math.abs(world.width - scene.clientWidth) < 1) return;
      world.stop();
      world = build(Matter);
    },
  };
}

function finale(scene) {
  const group = letters(scene.querySelector('[data-letters]'));
  const progress = follow(() => clamp(1 - scene.getBoundingClientRect().top / innerHeight));
  return {
    measure: group.measure,
    update() {
      const [p, moving] = progress();
      const n = group.list.length;
      const busy = group.draw((i) => ease(span(p, 0.25 + (i / n) * 0.4, 0.6 + (i / n) * 0.4)));
      return moving || busy || (!paused && onScreen(scene));
    },
  };
}

function heading(el) {
  const group = letters(el);
  const enter = entrance(group.list.length);
  return {
    measure: group.measure,
    update(now) {
      const intro = enter(now);
      return group.draw(intro.at) || intro.busy || (!paused && onScreen(el));
    },
  };
}

function pauseButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pause';
  const show = () => {
    button.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paused ? 'M7 4l12 8-12 8z' : 'M8 5v14M16 5v14'}"/></svg>`;
  };
  button.addEventListener('click', () => {
    paused = !paused;
    localStorage.setItem('motion', paused ? 'paused' : 'playing');
    show();
    wake();
  });
  show();
  document.body.append(button);
}

function start() {
  document.documentElement.classList.add('motion');
  pauseButton();
  updates.push(follower);
  const kinds = { hero, builds, carousel, skills, finale };
  const scenes = [
    ...$$('[data-scene]').map((el) => kinds[el.dataset.scene](el)),
    ...$$('.band [data-letters]').map(heading),
  ];
  const measure = () => {
    for (const s of scenes) s.measure?.();
    wake();
  };
  measure();
  for (const s of scenes) if (s.update) updates.push(s.update);
  wake();

  addEventListener('visibilitychange', wake);
  document.fonts.ready.then(measure);
  addEventListener('resize', measure);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -9999;
    wake();
  });
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) start();
