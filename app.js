/* ============================================================
   个人作品集 · 交互脚本
   1) 技能雷达图  2) 滚动进度与导航  3) 进入动画  4) 移动端菜单 / 打印
   ============================================================ */

(function () {
  'use strict';

  /* ---------- 1. 技能雷达图 ---------- */
  // old = 传统设计师技能；new = 当前生成式 AI 的设计能力（个人研判示意）
  const skills = [
    { name: '用户洞察', old: 90, new: 42 },
    { name: '视觉表达', old: 82, new: 93 },
    { name: '原型实现', old: 74, new: 95 },
    { name: '创意发散', old: 70, new: 96, key: true },
    { name: '情感共鸣', old: 96, new: 30, key: true },
    { name: '伦理判断', old: 88, new: 24, key: true },
    { name: '系统思维', old: 84, new: 56 },
    { name: '协作沟通', old: 92, new: 45 }
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const cx = 230, cy = 205, radius = 140, count = skills.length;

  function point(i, value) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const r = (radius * value) / 100;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  }

  function polygonPoints(values) {
    return values.map((v, i) => point(i, v).map(n => n.toFixed(1)).join(',')).join(' ');
  }

  function make(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    return el;
  }

  function drawRadar() {
    const grid = document.getElementById('radarGrid');
    const labels = document.getElementById('radarLabels');
    const dots = document.getElementById('radarDots');
    if (!grid || !labels || !dots) return;

    // 同心网格
    [25, 50, 75, 100].forEach(level => {
      grid.appendChild(make('polygon', {
        points: polygonPoints(skills.map(() => level)),
        class: 'radar-grid-line'
      }));
    });

    // 轴线与标签
    skills.forEach((skill, i) => {
      const [x, y] = point(i, 100);
      grid.appendChild(make('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'radar-axis' }));

      const [lx, ly] = point(i, 118);
      const cos = Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / count);
      const anchor = cos > 0.25 ? 'start' : cos < -0.25 ? 'end' : 'middle';
      const text = make('text', {
        x: lx.toFixed(1), y: (ly + 4).toFixed(1),
        'text-anchor': anchor,
        class: 'radar-label' + (skill.key ? ' key' : '')
      });
      text.textContent = skill.name;
      labels.appendChild(text);

      const [dx, dy] = point(i, skill.new);
      dots.appendChild(make('circle', { cx: dx.toFixed(1), cy: dy.toFixed(1), r: 3.5, class: 'radar-dot' }));
    });

    document.getElementById('polyOld').setAttribute('points', polygonPoints(skills.map(s => s.old)));
    document.getElementById('polyNew').setAttribute('points', polygonPoints(skills.map(s => s.new)));

    // 技能条形清单
    const list = document.getElementById('skillList');
    if (list) {
      list.innerHTML = skills.map(s => {
        const diff = s.new - s.old;
        const who = diff > 15
          ? '<span class="who ai">AI 强</span>'
          : diff < -15
            ? '<span class="who human">人 强</span>'
            : '<span class="who balanced">互补</span>';
        return `<div class="skill-row">
          <span>${s.name}</span>
          <div class="skill-bars">
            <div class="skill-bar old"><i style="width:${s.old}%"></i></div>
            <div class="skill-bar new"><i style="width:${s.new}%"></i></div>
          </div>
          ${who}
        </div>`;
      }).join('');
    }

    // 图例切换
    const oldPoly = document.getElementById('polyOld');
    const newPoly = document.getElementById('polyNew');
    const dotGroup = document.getElementById('radarDots');
    document.querySelectorAll('.legend-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.legend-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.mode;
        oldPoly.style.opacity = (mode === 'new') ? '0' : '1';
        newPoly.style.opacity = (mode === 'old') ? '0' : '1';
        dotGroup.style.opacity = (mode === 'old') ? '0' : '1';
      });
    });
  }

  /* ---------- 2. 滚动进度 + 当前章节高亮 ---------- */
  function initScroll() {
    const bar = document.getElementById('scrollProgress');
    const links = Array.from(document.querySelectorAll('.nav-link'));
    const sections = Array.from(document.querySelectorAll('section[data-section]'));
    let ticking = false;

    function update() {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      const percent = scrollable > 0 ? (doc.scrollTop / scrollable) * 100 : 0;
      if (bar) bar.style.width = percent + '%';

      let current = sections[0] && sections[0].dataset.section;
      const line = window.innerHeight * 0.38;
      sections.forEach(sec => {
        if (sec.getBoundingClientRect().top <= line) current = sec.dataset.section;
      });
      links.forEach(link => link.classList.toggle('active', link.dataset.section === current));
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- 3. 进入动画 ---------- */
  function initReveal() {
    const targets = document.querySelectorAll('.block, .stat, .profile-card, .philosophy-card, .case-card, .cilo-strip');
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    targets.forEach(el => { el.classList.add('reveal'); observer.observe(el); });
  }

  /* ---------- 4. 菜单 / 打印 / 返回顶部 ---------- */
  function initControls() {
    const menuBtn = document.getElementById('menuBtn');
    const sidebar = document.getElementById('sidebar');
    if (menuBtn && sidebar) {
      menuBtn.addEventListener('click', () => {
        const open = sidebar.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
      document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
          sidebar.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    const printBtn = document.getElementById('printBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const backTop = document.getElementById('backTop');
    if (backTop) backTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    drawRadar();
    initScroll();
    initReveal();
    initControls();
  });
})();
