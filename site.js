// Shared behaviour for every page. Load before dc-runtime.js.
//
// Each page's component is built on one of these:
//   home:         class Component extends egPage(DCLogic) { ... }
//   case studies: class Component extends egCaseStudy(DCLogic) { get images() { ... } }
// A page that overrides componentDidMount / componentWillUnmount / renderVals calls super first.

const EG_EMAIL = 'emilyagottlieb@gmail.com';

// Nav bar, phone menu and the "Copy email" button.
function egPage(DCLogic) {
  return class extends DCLogic {
    // scroll distance after which the phone nav gets its solid background
    get navSolidAt() { return 80; }

    componentDidMount() {
      const html = document.documentElement;
      // desktop: the nav slides away after scrolling down and comes back while the pointer is near the top of the window
      this._navAway = () => {
        html.classList.toggle('nav-away', window.scrollY > 80);
        const solid = window.scrollY > this.navSolidAt;
        if (solid !== !!this.state.navSolid) this.setState({ navSolid: solid });
      };
      this._navPeek = (e) => { html.classList.toggle('nav-peek', e.clientY < 96 || !!e.target.closest?.('.site-nav')); };
      this._navLeave = (e) => { if (e.clientY > 0) html.classList.remove('nav-peek'); };
      // phone menu: close it when a link in it is chosen or when tapping anywhere outside the nav
      this._menuClose = (e) => {
        if (!this.state.menu) return;
        const hit = e.target.closest?.('.navlinks a, .site-nav');
        if (!hit || hit.matches('.navlinks a')) this.setState({ menu: false });
      };
      window.addEventListener('scroll', this._navAway, { passive: true });
      document.addEventListener('mousemove', this._navPeek, { passive: true });
      html.addEventListener('mouseleave', this._navLeave);
      document.addEventListener('click', this._menuClose, true);
      this._navAway();
    }

    componentWillUnmount() {
      window.removeEventListener('scroll', this._navAway);
      document.removeEventListener('mousemove', this._navPeek);
      document.documentElement.removeEventListener('mouseleave', this._navLeave);
      document.removeEventListener('click', this._menuClose, true);
      document.documentElement.classList.remove('nav-away', 'nav-peek');
      clearTimeout(this._copiedT);
    }

    toggleMenu = () => this.setState({ menu: !this.state.menu });

    copyEmail = () => {
      const done = () => {
        this.setState({ copied: true });
        clearTimeout(this._copiedT);
        this._copiedT = setTimeout(() => this.setState({ copied: false }), 2000);
      };
      // older browsers without the clipboard API: copy from a hidden text field
      const fallback = () => {
        try {
          const t = document.createElement('textarea');
          t.value = EG_EMAIL;
          t.setAttribute('readonly', '');
          t.style.position = 'fixed';
          t.style.opacity = '0';
          document.body.appendChild(t);
          t.select();
          document.execCommand('copy');
          t.remove();
        } catch (e) {}
        done();
      };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(EG_EMAIL).then(done, fallback);
      else fallback();
    };

    renderVals() {
      const st = this.state;
      return {
        copyEmail: this.copyEmail,
        copyLabel: st.copied ? 'Email copied' : 'Copy email',
        toggleMenu: this.toggleMenu,
        menuOpen: st.menu ? 'true' : 'false',
        menuLabel: st.menu ? 'Close menu' : 'Open menu',
        menuCls: st.menu ? 'menu-open' : '',
        // phones: the nav gets a background once the page has scrolled (desktop styles override this)
        navBg: st.navSolid ? 'rgba(199,216,217,.92)' : 'transparent',
        navShadow: st.navSolid ? '0 10px 30px rgba(32,55,70,.10)' : 'none',
      };
    }
  };
}

// Case-study pages: images that open large (with pinch-zoom on phones) and the results circles.
// The page supplies `get images()`: { key: [src, alt] }, used by onClick="{{zoom.key}}".
function egCaseStudy(DCLogic) {
  return class extends egPage(DCLogic) {
    componentDidMount() {
      super.componentDidMount();
      // results circles fill once the section is in view, and reset when it leaves the screen
      this._statsScroll = () => {
        const el = this._stats;
        if (!el) return;
        const r = el.getBoundingClientRect(), vh = window.innerHeight;
        if (!this.state.statOn && r.top < vh * 0.72 && r.bottom > vh * 0.2) this.setState({ statOn: true });
        else if (this.state.statOn && (r.top > vh || r.bottom < 0)) this.setState({ statOn: false });
      };
      window.addEventListener('scroll', this._statsScroll, { passive: true });
      this._statsScroll();
      this._mountPinchZoom();
    }

    componentWillUnmount() {
      super.componentWillUnmount();
      window.removeEventListener('scroll', this._statsScroll);
      document.removeEventListener('touchstart', this._pzStart);
      document.removeEventListener('touchmove', this._pzMove);
      document.removeEventListener('touchend', this._pzEnd);
    }

    // enlarged image: pinch with two fingers to zoom in, drag with one finger to move around, pinch back out to reset
    _mountPinchZoom() {
      const z = this._pz = { s: 1, x: 0, y: 0 };
      const apply = (img) => { img.style.transform = z.s > 1.001 ? `translate(${z.x}px,${z.y}px) scale(${z.s})` : ''; };
      const mid = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
      const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1;
      this._pzStart = (e) => {
        const img = e.target.closest?.('.lb img');
        if (!img) return;
        const t = e.touches;
        img.style.transform = '';
        const base = img.getBoundingClientRect();
        apply(img);
        z.base = { x: base.left, y: base.top };
        if (t.length >= 2) {
          const m = mid(t);
          z.mode = 'pinch'; z.d0 = dist(t); z.s0 = z.s;
          z.qx = (m.x - z.base.x - z.x) / z.s; z.qy = (m.y - z.base.y - z.y) / z.s;
        } else if (t.length === 1 && z.s > 1.001) {
          z.mode = 'pan'; z.px = t[0].clientX - z.x; z.py = t[0].clientY - z.y;
        } else z.mode = null;
      };
      this._pzMove = (e) => {
        const img = e.target.closest?.('.lb img');
        if (!img || !z.mode) return;
        e.preventDefault();
        const t = e.touches;
        if (z.mode === 'pinch' && t.length >= 2) {
          const m = mid(t);
          z.s = Math.min(5, Math.max(1, z.s0 * dist(t) / z.d0));
          z.x = m.x - z.base.x - z.s * z.qx; z.y = m.y - z.base.y - z.s * z.qy;
        } else if (z.mode === 'pan' && t.length === 1) {
          z.x = t[0].clientX - z.px; z.y = t[0].clientY - z.py;
        }
        if (z.s <= 1.001) { z.s = 1; z.x = 0; z.y = 0; }
        apply(img);
      };
      this._pzEnd = (e) => { if (e.touches.length === 0) z.mode = null; else this._pzStart(e); };
      document.addEventListener('touchstart', this._pzStart, { passive: true });
      document.addEventListener('touchmove', this._pzMove, { passive: false });
      document.addEventListener('touchend', this._pzEnd, { passive: true });
    }

    setStats = (el) => { this._stats = el; };

    // one click handler per image, opening it in the enlarged view
    zoom = Object.fromEntries(Object.entries(this.images).map(([k, v]) => [k, () => this.setState({ lb: v })]));

    // tapping outside the image or the close button closes the enlarged view
    lbClose = (e) => {
      if (e?.target?.tagName === 'IMG') return;
      Object.assign(this._pz, { s: 1, x: 0, y: 0 });
      this.setState({ lb: null });
    };

    // nav links go to the home page; remember which section to scroll to once it opens
    remember(section) { try { sessionStorage.setItem('eg-goto', section); } catch (e) {} }
    goWork = () => this.remember('work');
    goAbout = () => this.remember('about');
    goServices = () => this.remember('services');
    goContact = () => this.remember('contact');

    renderVals() {
      const st = this.state;
      return {
        ...super.renderVals(),
        setStats: this.setStats,
        statCls: st.statOn ? 'on' : '',
        zoom: this.zoom,
        lbOpen: !!st.lb,
        lbSrc: st.lb ? st.lb[0] : '',
        lbAlt: st.lb ? st.lb[1] : '',
        lbClose: this.lbClose,
        goWork: this.goWork,
        goAbout: this.goAbout,
        goServices: this.goServices,
        goContact: this.goContact,
      };
    }
  };
}
