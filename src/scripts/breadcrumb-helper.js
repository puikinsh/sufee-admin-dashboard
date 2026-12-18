/**
 * Breadcrumb Helper Module
 * Dynamically generates breadcrumb based on data attributes
 */

export function initializeBreadcrumb() {
  const breadcrumbSection = document.querySelector('[data-breadcrumb]');
  if (!breadcrumbSection) {
    return;
  }

  const tool = new URLSearchParams(window.location.search).get('tool');
  const currentTool = [...document.querySelectorAll('#toolsSubmenu [data-tool]')].find(
    link => link.dataset.tool === tool
  );
  const pageTitle = currentTool ? 'Tools' : breadcrumbSection.dataset.breadcrumbTitle || 'Page';
  const pagePath = breadcrumbSection.dataset.breadcrumbPath || '';

  // Parse the path (format: "Section|Page|Subpage")
  const pathParts = pagePath.split('|').filter(Boolean);

  // Build breadcrumb items
  let breadcrumbItems = '<li class="breadcrumb-item"><a href="index.html">Home</a></li>';

  pathParts.forEach((part, index) => {
    if (index === pathParts.length - 1) {
      // Last item is active
      breadcrumbItems += `<li class="breadcrumb-item active" aria-current="page">${part}</li>`;
    } else {
      // Other items are just text (could be links if needed)
      breadcrumbItems += `<li class="breadcrumb-item">${part}</li>`;
    }
  });

  // Background + border come from .breadcrumb-section in components/header.scss
  // — do NOT use bg-light/bg-body-tertiary utilities here, they override the
  // themed styles and break dark mode.
  const html = `
        <!-- Breadcrumbs -->
        <div class="breadcrumb-section py-3">
            <div class="container-fluid">
                <div class="row align-items-center">
                    <div class="col-md-6">
                        <h1 class="h4 mb-0">${pageTitle}</h1>
                    </div>
                    <div class="col-md-6">
                        <nav aria-label="breadcrumb" class="float-md-end">
                            <ol class="breadcrumb mb-0">
                                ${breadcrumbItems}
                            </ol>
                        </nav>
                    </div>
                </div>
            </div>
        </div>
    `;

  breadcrumbSection.outerHTML = html;
  if (currentTool) {
    const item = document.createElement('li');
    item.className = 'breadcrumb-item active';
    item.setAttribute('aria-current', 'page');
    item.textContent = currentTool.querySelector('.nav-text').textContent;
    document.querySelector('.breadcrumb-section ol').append(item);
  }
}
