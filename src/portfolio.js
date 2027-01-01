// Portfolio browser windows: each live site loads into an interactive, scrollable iframe once its
// window nears the viewport. The screenshot underneath stays visible until the site has loaded, and
// stays as the fallback when the site may not be framed here (data-frame-hosts lists the only hosts
// that site allows to frame it).

const FRAME_TIMEOUT = 15000;
// Each site renders at a standard laptop viewport and is scaled to fit its window, so the layout is
// exactly what a desktop visitor sees (Noah, 2026-11-08), on every screen size.
// Desktop mode (2026-12-31): windows narrower than 1440px rendered the site at their own width,
// about 1080px on a laptop, where Gym Grindz switches to its menu button and Beauty & Wellness drops
// a nav link. Below 1440px the site now renders at a 1440px desktop width, scaled to the window.
const DESKTOP_W = 1440;
const MIN_NATIVE = 1440;
// Phone windows render the site at the window's own width (its real mobile layout), but never
// narrower than the narrowest real phone: below 320px the client sites' text runs off the side.
const MIN_PHONE = 320;

export function initFrames(windows) {
  if (!windows.length) return;
  // Phones: the window is sized (in CSS) so the client name, the window and "Open Live Website" fit
  // on one screen; this measures the name block and the button of each project for that sum.
  const chrome = () => {
    for (const w of windows) {
      const li = w.closest('.project');
      const head = li?.querySelector('.project__head');
      const btn = li?.querySelector('.link-out');
      if (head && btn) li.style.setProperty('--chrome-h', Math.ceil(head.offsetHeight + btn.offsetHeight) + 'px');
    }
  };
  chrome();
  window.addEventListener('resize', chrome);
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        io.unobserve(en.target);
        mount(en.target);
      }
    },
    { rootMargin: '600px 0px' },
  );
  for (const w of windows) {
    const hosts = w.dataset.frameHosts?.split(/\s+/).filter(Boolean);
    if (hosts && !hosts.includes(location.hostname)) {
      // This origin is not on the embedded site's frame-ancestors list, so the browser will
      // refuse the frame and paint its own "refused to connect" error inside our window. A
      // refused frame still fires load, so there is no way to catch that after mounting -- the
      // only move is not to mount it here. A window with a screenshot behind it shows that;
      // the Smiles window has none and shows its off-site card instead.
      const still = w.querySelector('.browser__scroll, .browser__shot');
      w.classList.add(still ? 'is-shot' : 'is-offsite');
      continue;
    }
    io.observe(w);
  }
}

function mount(win) {
  const view = win.querySelector('.browser__view');
  const frame = document.createElement('iframe');
  frame.className = 'browser__frame';
  frame.src = win.dataset.src;
  frame.title = win.dataset.title;
  frame.loading = 'lazy';
  // Out of the tab order: keyboard users take "Open Live Website" beside the window instead of
  // tabbing through someone else's whole site. Mouse, trackpad and touch still use the embed.
  frame.tabIndex = -1;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
  // Only fall back to a still if this window actually has one behind the frame. The Smiles
  // window deliberately has none, and hiding its iframe on a slow load would leave an empty
  // box with nothing in it at all.
  const hasStill = !!win.querySelector('.browser__scroll, .browser__shot');
  const timer = hasStill ? setTimeout(() => win.classList.add('is-shot'), FRAME_TIMEOUT) : null;
  frame.addEventListener('load', () => {
    if (timer) clearTimeout(timer);
    win.classList.remove('is-shot');
    win.classList.add('is-live');
  });
  view.setAttribute('data-lenis-prevent', ''); // wheel and touch scroll the site, not the page
  // Crisp windows (2026-11-08): a window 1024px or wider shows the site at its own width, unscaled,
  // exactly as if opened directly (still the site's desktop layout). A fractional CSS scale on the
  // 1440px page was resampled after drawing and looked frosted on 1x screens. Narrower windows (phones,
  // high-density screens) keep the 1440px desktop view scaled to fit.
  const fit = () => {
    const W = view.clientWidth;
    // Phones show a phone-shaped window (taller than wide): the site renders there unscaled at the
    // window's own size, which is its real mobile layout at full crispness (2026-11-10).
    const H = view.clientHeight;
    const phone = H > W;
    if (phone && W < MIN_PHONE) {
      // A window narrower than a phone: the 320px phone layout, scaled down to fit.
      frame.width = MIN_PHONE;
      frame.height = Math.round((H * MIN_PHONE) / W);
      view.classList.remove('is-native');
      view.style.setProperty('--frame-w', MIN_PHONE + 'px');
      view.style.setProperty('--frame-h', frame.height + 'px');
      view.style.setProperty('--frame-scale', String(W / MIN_PHONE));
      return;
    }
    const native = W >= MIN_NATIVE || phone;
    view.classList.toggle('is-native', native);
    if (native) {
      frame.width = W;
      frame.height = H;
      view.style.removeProperty('--frame-w');
      view.style.removeProperty('--frame-h');
      view.style.setProperty('--frame-scale', '1');
      return;
    }
    // Same shape as the window, so the scaled site fills it edge to edge.
    frame.width = DESKTOP_W;
    frame.height = Math.round((H * DESKTOP_W) / W);
    view.style.setProperty('--frame-w', DESKTOP_W + 'px');
    view.style.setProperty('--frame-h', frame.height + 'px');
    view.style.setProperty('--frame-scale', String(W / DESKTOP_W));
  };
  new ResizeObserver(fit).observe(view);
  fit();
  view.append(frame);
}

/* ---------- Project index rail ----------
   A standing version of the site's shot line: a hairline down the left of the
   case-study list with the same 7px --flash ball the .shot device carries at
   its tip. The ball marks the project you are reading and travels as you
   scroll, so the index reports position instead of decorating the margin.

   Built from the list itself, so adding a project to portfolio/index.html adds
   its stop here with no edit. Below two projects an index is noise, so there
   isn't one. Links are plain in-page anchors, inserted before main.js collects
   a[href^="#"], so they inherit the site's land-under-the-nav-and-focus
   behaviour rather than repeating that scroll logic here. */
export function initProjectRail(list) {
  if (!list) return;
  const projects = [...list.querySelectorAll('.project[id]')];
  if (projects.length < 2) return;

  const wrap = document.createElement('div');
  wrap.className = 'projects-wrap';
  list.parentNode.insertBefore(wrap, list);
  wrap.append(list);

  const nav = document.createElement('nav');
  nav.className = 'rail';
  nav.setAttribute('aria-label', 'Projects');
  nav.innerHTML =
    '<div class="rail__inner">' +
    '<span class="rail__line" aria-hidden="true"></span>' +
    '<span class="rail__ball" aria-hidden="true"></span>' +
    '<ol class="rail__list"></ol>' +
    '</div>';

  const ol = nav.querySelector('.rail__list');
  const links = projects.map((p, i) => {
    const num = p.querySelector('.project__num')?.textContent.trim() || String(i + 1).padStart(2, '0');
    const name = p.querySelector('.project__name')?.textContent.replace(/\s+/g, ' ').trim() || p.id;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.className = 'rail__link';
    a.href = '#' + p.id;
    a.innerHTML = '<span class="rail__num"></span><span class="rail__name"></span>';
    a.querySelector('.rail__num').textContent = num;
    a.querySelector('.rail__name').textContent = name;
    li.append(a);
    ol.append(li);
    return a;
  });

  wrap.prepend(nav);

  let active = -1;
  const place = () => {
    const a = links[active < 0 ? 0 : active];
    if (!a) return;
    nav.style.setProperty('--ball-y', Math.round(a.offsetTop + a.offsetHeight / 2 - 3.5) + 'px');
  };
  const setActive = (i) => {
    if (i === active || i < 0) return;
    active = i;
    links.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    place();
  };

  // A band across the upper middle of the viewport: whichever project crosses
  // it is the one being read. The topmost wins when two overlap on a short
  // project, so the index never flickers between neighbours.
  const seen = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
        if (!seen.size) return;
        setActive(Math.min(...[...seen].map((p) => projects.indexOf(p))));
      },
      { rootMargin: '-28% 0px -56% 0px' },
    );
    projects.forEach((p) => io.observe(p));
  }

  // Placed and revealed synchronously: reading offsetTop has already forced
  // layout, and a requestAnimationFrame never fires while the tab is in the
  // background, which left the ball invisible on a page opened in a new tab.
  setActive(0);
  place();
  nav.classList.add('is-ready');
  // The display face changes the link heights when it swaps in.
  document.fonts?.ready.then(place);
  window.addEventListener('resize', place);
}

/* ---------- Project Info ----------
   Each project's case study (what they needed, what we built) sits in a closed panel under its own
   button. A closed panel is [hidden], so it takes no space and is out of the tab order and the
   accessibility tree. Projects open and close independently. */
export function initProjectInfo(buttons, { reduceMotion }) {
  for (const btn of buttons) {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    const label = btn.querySelector('.info-btn__label');
    if (!panel || !label) continue;
    let anim = null;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Hide Project Info' : 'Project Info';
      // A click mid-animation carries on from the height showing now.
      const from = panel.hidden ? 0 : panel.offsetHeight;
      anim?.cancel();
      if (reduceMotion) {
        panel.hidden = !open;
        return;
      }
      panel.hidden = false;
      const to = open ? panel.offsetHeight : 0;
      panel.style.overflow = 'hidden';
      // The row gap above the panel is part of the movement, so nothing jumps at either end.
      const gap = parseFloat(getComputedStyle(panel.parentElement).rowGap) || 0;
      const at = (height) => ({
        height: height + 'px',
        marginTop: (height ? 0 : -gap) + 'px',
        opacity: height ? 1 : 0,
      });
      const run = panel.animate([at(from), at(to)], {
        duration: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
      anim = run;
      run.onfinish = () => {
        panel.style.overflow = '';
        panel.hidden = !open;
        anim = null;
      };
    });
  }
}
