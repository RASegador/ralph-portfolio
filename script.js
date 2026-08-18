/* ============================================================
   PAPER PORTFOLIO — INTERACTIONS & ANIMATIONS
   ============================================================ */

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- inject dynamic content ---------- */
(function renderContent(){
  // Services
  const servicesGrid = document.querySelector('.services-grid');
  servicesGrid.innerHTML = SERVICES.map(s => `
    <div class="service-card">
      <span class="service-icon"><svg viewBox="0 0 24 24" width="22" height="22">${ICONS[s.icon]||''}</svg></span>
      <h4>${s.title}</h4>
      <p>${s.desc}</p>
      <div class="tag-row">${s.tags.map(t=>`<span class="tag-chip">${t}</span>`).join('')}</div>
    </div>
  `).join('');

  // Skills
  const skillsGrid = document.getElementById('skillsGrid');
  skillsGrid.innerHTML = SKILL_GROUPS.map(g => `
    <div class="skill-card c-${g.color}">
      <h4>${g.title}</h4>
      ${g.skills.map(([name,pct]) => `
        <div class="skill-row">
          <div class="skill-label"><span>${name}</span><b>${pct}%</b></div>
          <div class="skill-track"><div class="skill-fill" data-pct="${pct}"></div></div>
        </div>
      `).join('')}
    </div>
  `).join('');

  // Projects
  const projectsStack = document.getElementById('projectsStack');
  projectsStack.innerHTML = PROJECTS.map(p => `
    <div class="project-card ${p.color}">
      <span class="project-tag">${p.tag}</span>
      <h3>${p.name}</h3>
      <h4>${p.subtitle}</h4>
      <p class="desc">${p.desc}</p>
      <div class="feature-tags">${p.features.map(f=>`<span>${f}</span>`).join('')}</div>
      <div class="project-meta">
        <div><span class="k">TECHNOLOGIES</span><span class="v tech-pills">${p.tech.map(t=>`<span>${t}</span>`).join('')}</span></div>
        <div><span class="k">PLATFORMS</span><span class="v">${p.platforms}</span></div>
      </div>
      <a class="project-link" href="${p.link}" target="_blank" rel="noopener">View Live Project <span>&rarr;</span></a>
    </div>
  `).join('');

  // Timeline
  const timeline = document.getElementById('timeline');
  timeline.innerHTML = TIMELINE.map(t => `
    <div class="tl-item">
      <div class="tl-year">${t.year}</div>
      <span class="tl-dot"></span>
      <div class="tl-card">
        <h4>${t.title}</h4>
        <p>${t.desc}</p>
      </div>
    </div>
  `).join('');

  // Contacts
  const contactLinks = document.getElementById('contactLinks');
  contactLinks.innerHTML = CONTACTS.map(c => `
    <a class="contact-card" href="${c.href}" target="_blank" rel="noopener">
      <span class="c-icon"><svg viewBox="0 0 24 24" width="18" height="18">${ICONS[c.icon]||''}</svg></span>
      <span>
        <span class="c-label">${c.label}</span>
        <span class="c-value">${c.value}</span>
      </span>
    </a>
  `).join('');
})();

/* ---------- loader ---------- */
window.addEventListener('load', () => {
  const loader = document.getElementById('loader');
  setTimeout(() => loader.classList.add('hide'), 500);
});

/* ---------- mobile nav ---------- */
const hamburger = document.getElementById('hamburger');
const navLinks = document.querySelector('.nav-links');
hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  if(navLinks.classList.contains('open')){
    navLinks.style.display='flex';
    navLinks.style.position='absolute';
    navLinks.style.top='64px';
    navLinks.style.left='16px';
    navLinks.style.right='16px';
    navLinks.style.background='var(--paper-0)';
    navLinks.style.flexDirection='column';
    navLinks.style.padding='10px';
    navLinks.style.borderRadius='8px';
    navLinks.style.boxShadow='var(--shadow-lift)';
  } else {
    navLinks.style.display='';
  }
});
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  navLinks.classList.remove('open'); navLinks.style.display='';
}));

/* ---------- active nav link on scroll ---------- */
const sections = document.querySelectorAll('.section');
const tapeLinks = document.querySelectorAll('.tape-link');
function setActiveLink(){
  let current = sections[0].id;
  const y = window.scrollY + window.innerHeight * 0.35;
  sections.forEach(sec => { if (y >= sec.offsetTop) current = sec.id; });
  tapeLinks.forEach(l => l.classList.toggle('active-link', l.getAttribute('href') === '#'+current));
}
window.addEventListener('scroll', setActiveLink, {passive:true});
setActiveLink();

/* ---------- GSAP scroll animations ---------- */
gsap.registerPlugin(ScrollTrigger);

// section headers unfold
document.querySelectorAll('.section-head').forEach(head => {
  gsap.from(head.children, {
    scrollTrigger:{trigger:head, start:'top 82%'},
    y:36, opacity:0, duration:.8, stagger:.12, ease:'power3.out'
  });
});

// hero note drop-in
gsap.from('.hero-note', {y:60, opacity:0, rotate:-8, duration:1, ease:'power3.out', delay:.3});
gsap.from('.hero-scene', {y:60, opacity:0, rotate:6, duration:1, ease:'power3.out', delay:.5});
gsap.from('.paperclip', {y:-40, opacity:0, duration:.7, delay:1.1, ease:'bounce.out'});

// preview cards "placed down" stagger
gsap.from('.preview-card', {
  scrollTrigger:{trigger:'.preview-row', start:'top 88%'},
  y:70, opacity:0, rotate:(i)=> (i%2===0? -10:10), duration:.85, stagger:.12, ease:'back.out(1.6)'
});

gsap.from('.quote-strip', {
  scrollTrigger:{trigger:'.quote-strip', start:'top 92%'},
  scale:.85, opacity:0, duration:.7, ease:'back.out(2)'
});

// about
gsap.from('.about-bio', {scrollTrigger:{trigger:'.about-bio', start:'top 85%'}, x:-60, opacity:0, duration:.9, ease:'power3.out'});
gsap.from('.brand-card', {scrollTrigger:{trigger:'.brand-card', start:'top 88%'}, x:60, opacity:0, duration:.9, ease:'power3.out'});
gsap.from('.services-list', {scrollTrigger:{trigger:'.services-list', start:'top 90%'}, x:60, opacity:0, duration:.9, delay:.1, ease:'power3.out'});

gsap.from('.service-card', {
  scrollTrigger:{trigger:'.services-grid', start:'top 85%'},
  y:50, opacity:0, duration:.7, stagger:{each:.08, from:'start'}, ease:'power3.out'
});

// skills: card pop + bar fill
gsap.from('.skill-card', {
  scrollTrigger:{trigger:'.skills-grid', start:'top 85%'},
  y:60, opacity:0, rotate:-3, duration:.8, stagger:.1, ease:'power3.out'
});
document.querySelectorAll('.skill-fill').forEach(fill => {
  const pct = fill.dataset.pct;
  gsap.to(fill, {
    width: pct+'%',
    scrollTrigger:{trigger:fill, start:'top 92%'},
    duration:1.3, ease:'power2.out'
  });
});

// projects: unfold like paper opening
gsap.utils.toArray('.project-card').forEach((card,i) => {
  gsap.from(card, {
    scrollTrigger:{trigger:card, start:'top 85%'},
    scaleY:.15, opacity:0, transformOrigin:'top center', duration:1, ease:'power4.out'
  });
});

// timeline items slide in from side, alternating
gsap.utils.toArray('.tl-item').forEach((item,i) => {
  gsap.from(item, {
    scrollTrigger:{trigger:item, start:'top 88%'},
    x: i%2===0 ? -50 : 50, opacity:0, duration:.8, ease:'power3.out'
  });
  gsap.from(item.querySelector('.tl-dot'), {
    scrollTrigger:{trigger:item, start:'top 88%'},
    scale:0, duration:.5, delay:.3, ease:'back.out(3)'
  });
});

// contact cards
gsap.from('.contact-card', {
  scrollTrigger:{trigger:'.contact-links', start:'top 88%'},
  y:40, opacity:0, duration:.6, stagger:.06, ease:'power3.out'
});
gsap.from('.send-plane', {
  scrollTrigger:{trigger:'.send-plane', start:'top 92%'},
  x:80, opacity:0, rotate:20, duration:.9, ease:'power3.out'
});

// floating origami decorations gentle parallax + rotation on scroll
gsap.utils.toArray('.float-deco').forEach((el,i) => {
  gsap.to(el, {
    y: '+=40', rotate: i%2===0 ? 12 : -12,
    scrollTrigger:{trigger:el, start:'top bottom', end:'bottom top', scrub:1.4}
  });
});

/* ---------- subtle 3D tilt on pointer for data-tilt elements ---------- */
document.querySelectorAll('[data-tilt]').forEach(el => {
  el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left)/r.width - .5;
    const py = (e.clientY - r.top)/r.height - .5;
    gsap.to(el, {rotateY: px*6, rotateX: -py*6, transformPerspective:800, duration:.4, ease:'power2.out'});
  });
  el.addEventListener('mouseleave', () => {
    gsap.to(el, {rotateY:0, rotateX:0, duration:.5, ease:'power2.out'});
  });
});

/* ---------- smooth-scroll between sections on nav click ---------- */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const id = link.getAttribute('href');
    const target = document.querySelector(id);
    if(!target) return;
    e.preventDefault();
    const y = target.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({top:y, behavior:'smooth'});
  });
});
