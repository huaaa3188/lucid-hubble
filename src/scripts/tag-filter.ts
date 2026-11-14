let cleanup: (() => void) | null = null;

export function cleanupTagFilter() {
  cleanup?.();
  cleanup = null;
}

export function initTagFilter() {
  cleanupTagFilter();

  const blogSection = document.getElementById('blog');
  if (!blogSection) return;

  const filterBar = document.getElementById('filter-bar');
  const activeSummaryElement = document.getElementById('active-filter-summary');
  const clearFilterButton = document.getElementById('clear-filter');
  const resetEmptyButton = document.getElementById('reset-empty-filter');
  const countElement = document.getElementById('posts-count');
  const emptyElement = document.getElementById('posts-empty');
  const searchInput = document.getElementById('post-search');

  const postCards = Array.from(blogSection.querySelectorAll<HTMLElement>('.post-card'));
  const cardTagButtons = Array.from(blogSection.querySelectorAll<HTMLButtonElement>('.tag-btn'));
  const barTagButtons = Array.from(blogSection.querySelectorAll<HTMLButtonElement>('.filter-tag-btn'));

  let activeTag = '';
  let searchQuery = '';

  const syncTagButtons = () => {
    cardTagButtons.forEach((button) => {
      const isActive = Boolean(activeTag) && button.dataset.tag === activeTag;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    barTagButtons.forEach((button) => {
      const btnTag = button.dataset.tag || '';
      const isActive = btnTag === activeTag;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  };

  const syncUrlTagParam = (tag: string) => {
    try {
      const url = new URL(window.location.href);
      if (tag) {
        url.searchParams.set('tag', tag);
      } else {
        url.searchParams.delete('tag');
      }
      const nextRelative = `${url.pathname}${url.search}${url.hash}`;
      const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextRelative !== currentRelative) {
        window.history.replaceState(null, '', nextRelative);
      }
    } catch {
      // Ignore history API issues
    }
  };

  const applyFilters = ({ syncUrl = true } = {}) => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const hasFilter = Boolean(activeTag || normalizedQuery);
    let visibleCount = 0;

    postCards.forEach((card) => {
      const tags = (card.dataset.tags || '').split(',').filter(Boolean);
      const haystack = card.dataset.search || '';
      const matchesTag = !activeTag || tags.includes(activeTag);
      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
      const isVisible = matchesTag && matchesQuery;

      card.classList.toggle('is-filtered-out', !isVisible);
      if (isVisible) visibleCount += 1;
    });

    syncTagButtons();

    if (countElement) {
      countElement.textContent = hasFilter
        ? `SHOWING: ${visibleCount} / ${postCards.length}`
        : `TOTAL: ${postCards.length}`;
    }

    if (filterBar && activeSummaryElement) {
      if (hasFilter) {
        const parts: string[] = [];
        if (activeTag) parts.push(`[#${activeTag}]`);
        if (normalizedQuery) parts.push(`"${searchQuery.trim()}"`);
        activeSummaryElement.textContent = parts.join(' + ');
        filterBar.classList.remove('hidden');
      } else {
        activeSummaryElement.textContent = '';
        filterBar.classList.add('hidden');
      }
    }

    if (emptyElement) {
      emptyElement.classList.toggle('hidden', visibleCount > 0 || postCards.length === 0);
    }

    if (syncUrl) {
      syncUrlTagParam(activeTag);
    }
  };

  const setTag = (tag: string, syncUrl = true) => {
    activeTag = tag;
    applyFilters({ syncUrl });
  };

  const resetAll = () => {
    activeTag = '';
    searchQuery = '';
    if (searchInput instanceof HTMLInputElement) {
      searchInput.value = '';
    }
    applyFilters({ syncUrl: true });
  };

  const handleBlogClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const barButton = target.closest<HTMLButtonElement>('.filter-tag-btn');
    if (barButton) {
      const tag = barButton.dataset.tag || '';
      setTag(tag === activeTag && tag !== '' ? '' : tag);
      return;
    }

    const cardTagButton = target.closest<HTMLButtonElement>('.tag-btn');
    if (cardTagButton) {
      const tag = cardTagButton.dataset.tag || '';
      setTag(cardTagButton.classList.contains('is-active') ? '' : tag);
    }
  };

  const handleSearchInput = () => {
    if (!(searchInput instanceof HTMLInputElement)) return;
    searchQuery = searchInput.value;
    applyFilters({ syncUrl: false });
  };

  const initialTagParam = new URLSearchParams(window.location.search).get('tag') || '';
  if (initialTagParam) {
    const knownTag =
      barTagButtons.some((btn) => btn.dataset.tag === initialTagParam) ||
      cardTagButtons.some((btn) => btn.dataset.tag === initialTagParam);
    if (knownTag) {
      activeTag = initialTagParam;
    }
  }
  applyFilters({ syncUrl: false });

  blogSection.addEventListener('click', handleBlogClick);
  clearFilterButton?.addEventListener('click', resetAll);
  resetEmptyButton?.addEventListener('click', resetAll);
  searchInput?.addEventListener('input', handleSearchInput);

  cleanup = () => {
    blogSection.removeEventListener('click', handleBlogClick);
    clearFilterButton?.removeEventListener('click', resetAll);
    resetEmptyButton?.removeEventListener('click', resetAll);
    searchInput?.removeEventListener('input', handleSearchInput);
  };
}
