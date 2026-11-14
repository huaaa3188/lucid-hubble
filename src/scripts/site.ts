import { syncThemeAria, toggleTheme } from './theme';

let themeToggleCleanup: (() => void) | null = null;
let tocCleanup: (() => void) | null = null;
let backToTopCleanup: (() => void) | null = null;

function initThemeToggle() {
  themeToggleCleanup?.();
  themeToggleCleanup = null;

  const themeToggle = document.getElementById('theme-toggle');
  if (!themeToggle) return;

  const handleToggle = () => toggleTheme();
  themeToggle.addEventListener('click', handleToggle);
  syncThemeAria();
  themeToggleCleanup = () => themeToggle.removeEventListener('click', handleToggle);
}

function updateProgress() {
  const progressBar = document.getElementById('read-progress');
  if (!progressBar) return;

  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const documentHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrollPercent = documentHeight > 0 ? (scrollTop / documentHeight) * 100 : 0;
  progressBar.style.width = `${Math.min(100, Math.max(0, scrollPercent))}%`;
}

function initProgressBar() {
  const progressBar = document.getElementById('read-progress');
  if (!progressBar) return;

  window.removeEventListener('scroll', updateProgress);

  const isArticlePage = document.querySelector('article.post-detail-article');
  if (!isArticlePage) {
    progressBar.style.width = '0%';
    return;
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();
}

function initCodeBlocks() {
  const codeBlocks = document.querySelectorAll<HTMLPreElement>('.post-content pre');

  codeBlocks.forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-wrapper')) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'code-wrapper';

    const header = document.createElement('div');
    header.className = 'code-header';

    const language = pre.getAttribute('data-language') || 'text';
    const languageElement = document.createElement('span');
    languageElement.className = 'code-lang';
    languageElement.textContent = language.toUpperCase();

    const copyButton = document.createElement('button');
    copyButton.className = 'copy-btn';
    copyButton.type = 'button';
    copyButton.textContent = 'COPY';
    copyButton.setAttribute('aria-label', '复制代码');

    copyButton.addEventListener('click', async () => {
      const codeText = pre.querySelector('code')?.innerText || pre.innerText;

      try {
        await navigator.clipboard.writeText(codeText);
        copyButton.textContent = 'COPIED ✓';
        copyButton.classList.add('copied');
        window.setTimeout(() => {
          copyButton.textContent = 'COPY';
          copyButton.classList.remove('copied');
        }, 2000);
      } catch (error) {
        console.error('Failed to copy code:', error);
      }
    });

    header.append(languageElement, copyButton);
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.append(header, pre);
  });
}

function initResponsiveTables() {
  const tables = document.querySelectorAll<HTMLTableElement>('.post-content table');

  tables.forEach((table) => {
    if (table.parentElement?.classList.contains('table-scroll')) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    table.parentNode?.insertBefore(wrapper, table);
    wrapper.append(table);
  });
}

function initTocScrollSpy() {
  tocCleanup?.();
  tocCleanup = null;

  const headings = Array.from(
    document.querySelectorAll<HTMLElement>('.post-content h2[id], .post-content h3[id]')
  );
  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc-link'));
  const mobileToc = document.querySelector<HTMLDetailsElement>('.toc-mobile');

  if (!headings.length || !tocLinks.length) return;

  let rafId = 0;

  const updateActiveToc = () => {
    rafId = 0;

    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let activeId = headings[0]?.id || '';

    if (atBottom) {
      activeId = headings[headings.length - 1]?.id || activeId;
    } else {
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= 120) {
          activeId = heading.id;
        } else {
          break;
        }
      }
    }

    tocLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${activeId}`);
    });
  };

  const onScroll = () => {
    if (rafId) return;
    rafId = window.requestAnimationFrame(updateActiveToc);
  };

  const onMobileTocClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.closest('.toc-link') && mobileToc) {
      mobileToc.open = false;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  mobileToc?.addEventListener('click', onMobileTocClick);
  updateActiveToc();

  tocCleanup = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    mobileToc?.removeEventListener('click', onMobileTocClick);
  };
}

function initBackToTop() {
  backToTopCleanup?.();
  backToTopCleanup = null;

  const button = document.querySelector<HTMLButtonElement>('[data-scroll-top]');
  if (!button) return;

  const handleClick = () => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  button.addEventListener('click', handleClick);
  backToTopCleanup = () => button.removeEventListener('click', handleClick);
}

function initSiteInteractions() {
  initThemeToggle();
  initProgressBar();
  initCodeBlocks();
  initResponsiveTables();
  initTocScrollSpy();
  initBackToTop();
}

function cleanupSiteInteractions() {
  themeToggleCleanup?.();
  themeToggleCleanup = null;
  window.removeEventListener('scroll', updateProgress);
  tocCleanup?.();
  tocCleanup = null;
  backToTopCleanup?.();
  backToTopCleanup = null;
}

document.addEventListener('astro:page-load', initSiteInteractions);
document.addEventListener('astro:before-swap', cleanupSiteInteractions);
