// Light or dark. Runs before the page is drawn, so the wrong colours never flash. Follows the phone until someone taps the button.
{
const root = document.documentElement, sys = matchMedia('(prefers-color-scheme:dark)'), KEY = 'trip-theme';
const saved = () => { try { const t = localStorage.getItem(KEY); return t === 'dark' || t === 'light' ? t : ''; } catch { return ''; } };
const SUN = '<circle cx="12" cy="12" r="4.3"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5"/>', MOON = '<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2z"/>';
const calm = matchMedia('(prefers-reduced-motion:reduce)'), MKEY = 'trip-motion', off = () => { let m; try { m = localStorage.getItem(MKEY); } catch {} return m ? m === 'off' : calm.matches; };
const motion = () => { const o = off(), b = document.getElementById('motion'); root.dataset.motion = o ? 'off' : 'on'; if (b) b.textContent = o ? 'Turn movement on' : 'Turn movement off'; };
motion(); calm.addEventListener('change', motion);
let now, btn;
const set = t => {
  now = t; root.dataset.theme = t; document.querySelector('meta[name=theme-color]').content = t === 'dark' ? '#171026' : '#fff8ec';
  if (btn) { btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); btn.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${t === 'dark' ? SUN : MOON}</svg>`; }
};
const auto = () => set(saved() || (sys.matches ? 'dark' : 'light'));
auto(); sys.addEventListener('change', auto);
document.addEventListener('DOMContentLoaded', () => { motion(); document.getElementById('motion').onclick = () => { try { localStorage.setItem(MKEY, off() ? 'on' : 'off'); } catch {} motion(); }; btn = document.getElementById('theme'); set(now); btn.onclick = () => { const t = now === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(KEY, t); } catch {} set(t); }; });
}
