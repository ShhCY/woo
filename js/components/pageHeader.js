export function renderPageHeader(title, action = "") {
  return `
    <div class="page-header">
      <div class="page-heading">
        <h1 class="page-title">${title}</h1>
        <button class="mobile-menu-btn" id="mobileMenuBtn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="打开侧边导航栏">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg>
        </button>
      </div>
      <div class="actions">${action}</div>
    </div>
  `;
}
