// Loaded in <head> so the chosen theme applies before anything is drawn.
import { readTheme, type Theme } from './lib/theme';

const KEY = 'theme';
const root = document.documentElement;

function saved(): Theme {
  try {
    return readTheme(localStorage.getItem(KEY));
  } catch {
    return 'device';
  }
}

function apply(theme: Theme) {
  if (theme === 'device') root.removeAttribute('data-theme');
  else root.dataset.theme = theme;
}

apply(saved());

document.addEventListener('DOMContentLoaded', () => {
  let bar = document.querySelector('header.bar');
  if (!bar) {
    bar = document.createElement('header');
    bar.className = 'bar';
    document.body.prepend(bar);
  }
  const group = document.createElement('div');
  group.className = 'themes';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Theme');
  const buttons = (['device', 'light', 'dark'] as const).map((theme) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = theme[0]!.toUpperCase() + theme.slice(1);
    button.setAttribute('aria-pressed', String(theme === saved()));
    button.onclick = () => {
      apply(theme);
      try {
        localStorage.setItem(KEY, theme);
      } catch {
        // A private window: the choice lasts for this page only.
      }
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
    };
    return button;
  });
  group.append(...buttons);
  bar.append(group);
});
