
    (function () {
      'use strict';

      try {
        var PAGE_SIZE = 9;

        // Estado centralizado del listado
        var state = {
          category: 'Todos',
          onlyTools: false,
          query: '',
          visibleLimit: PAGE_SIZE
        };

        // Referencias DOM
        var searchInput = document.getElementById('blog-search');
        var searchClearBtn = document.getElementById('search-clear-btn');
        var searchStatus = document.getElementById('search-results-status');
        var filterPills = Array.prototype.slice.call(document.querySelectorAll('.filter-pill'));
        var toolToggle = document.getElementById('tool-filter-toggle');

        var destacadosSection = document.getElementById('destacados-section');
        var featuredLayout = document.getElementById('featured-layout');
        var pillarArticle = document.getElementById('pillar-article');
        var toolsAside = document.getElementById('tools-aside');

        var gridHeading = document.getElementById('grid-heading');
        var gridCountLabel = document.getElementById('grid-count-label');
        var articlesGrid = document.getElementById('articles-grid');
        var gridCards = Array.prototype.slice.call(articlesGrid.querySelectorAll('.article-card'));

        var emptyState = document.getElementById('empty-state');
        var resetFiltersBtn = document.getElementById('reset-filters-btn');
        var loadMoreWrap = document.getElementById('load-more-wrap');
        var loadMoreBtn = document.getElementById('load-more-btn');
        var loadMoreCount = document.getElementById('load-more-count');

        // Menú móvil

        /**
         * Normaliza texto a minúsculas y remueve tildes/diacríticos
         * para que búsquedas como "diagnostico" coincidan con "diagnóstico".
         */
        function normalizeText(str) {
          if (!str) return '';
          return str
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
        }

        /**
         * Pre-calcula el texto buscable (título + descripción) de cada tarjeta
         * para evitar lecturas repetidas del DOM en cada tecla.
         */
        function buildCardIndex(articleEl) {
          var titleEl = articleEl.querySelector('h3');
          var descEl = articleEl.querySelector('.card-desc, .pillar-desc');
          var titleText = titleEl ? titleEl.textContent : '';
          var descText = descEl ? descEl.textContent : '';
          return {
            el: articleEl,
            category: articleEl.getAttribute('data-categoria') || '',
            isTool: articleEl.getAttribute('data-tool') === 'true',
            searchBlob: normalizeText(titleText + ' ' + descText)
          };
        }

        var indexedPillar = pillarArticle ? buildCardIndex(pillarArticle) : null;
        var indexedGridCards = gridCards.map(buildCardIndex);
        var totalCatalogCount = indexedGridCards.length + (indexedPillar ? 1 : 0);

        /**
         * Evalúa si un artículo cumple con categoría, toggle interactivo y búsqueda.
         */
        function matchesFilters(item) {
          if (state.category !== 'Todos' && item.category !== state.category) {
            return false;
          }
          if (state.onlyTools && !item.isTool) {
            return false;
          }
          if (state.query) {
            var normalizedQuery = normalizeText(state.query);
            var terms = normalizedQuery.split(/\s+/).filter(Boolean);
            for (var i = 0; i < terms.length; i++) {
              if (item.searchBlob.indexOf(terms[i]) === -1) {
                return false;
              }
            }
          }
          return true;
        }

        /**
         * Verifica si hay algún filtro o búsqueda activa.
         */
        function hasActiveFilter() {
          return state.category !== 'Todos' || state.onlyTools || state.query.trim() !== '';
        }

        /**
         * Actualiza la interfaz completa (franja destacados, grilla, paginación,
         * estado vacío y región aria-live para accesibilidad).
         */
        function render() {
          var filtering = hasActiveFilter();
          var pillarMatches = indexedPillar ? matchesFilters(indexedPillar) : false;

          var matchingGrid = indexedGridCards.filter(matchesFilters);
          var totalMatches = matchingGrid.length + (pillarMatches ? 1 : 0);

          // 1. Control de la franja de Destacados
          if (!filtering) {
            // Vista por defecto: mostrar 2/3 Pilar + 1/3 Herramientas
            destacadosSection.classList.remove('is-hidden');
            if (toolsAside) toolsAside.classList.remove('is-hidden');
            if (pillarArticle) pillarArticle.classList.remove('is-hidden');
            featuredLayout.classList.remove('pillar-only');
            gridHeading.textContent = 'Todos los artículos';
          } else {
            // Vista filtrada: ocultar accesos rápidos repetidos y mostrar el Pilar solo si coincide
            if (toolsAside) toolsAside.classList.add('is-hidden');
            if (pillarMatches && pillarArticle) {
              destacadosSection.classList.remove('is-hidden');
              pillarArticle.classList.remove('is-hidden');
              featuredLayout.classList.add('pillar-only');
            } else {
              destacadosSection.classList.add('is-hidden');
            }
            gridHeading.textContent = 'Resultados';
          }

          // 2. Renderizar tarjetas de la grilla con paginación client-side (de a 9)
          var shownGridCount = 0;
          indexedGridCards.forEach(function (item) {
            item.el.classList.add('is-hidden');
          });

          matchingGrid.forEach(function (item, index) {
            if (index < state.visibleLimit) {
              item.el.classList.remove('is-hidden');
              shownGridCount++;
            }
          });

          // 3. Estado vacío vs grilla con resultados
          if (totalMatches === 0) {
            articlesGrid.classList.add('is-hidden');
            emptyState.classList.remove('is-hidden');
            loadMoreWrap.classList.add('is-hidden');
            gridCountLabel.textContent = '0 resultados';
          } else {
            emptyState.classList.add('is-hidden');
            if (matchingGrid.length === 0) {
              // Solo coincidió el artículo pilar
              articlesGrid.classList.add('is-hidden');
              loadMoreWrap.classList.add('is-hidden');
              gridCountLabel.textContent = '1 artículo destacado';
            } else {
              articlesGrid.classList.remove('is-hidden');
              var remaining = matchingGrid.length - shownGridCount;
              if (remaining > 0) {
                loadMoreWrap.classList.remove('is-hidden');
                loadMoreCount.textContent = 'Mostrando ' + shownGridCount + ' de ' + matchingGrid.length + ' artículos en la grilla';
              } else {
                loadMoreWrap.classList.add('is-hidden');
              }

              if (!filtering) {
                gridCountLabel.textContent = 'Mostrando ' + shownGridCount + ' de ' + matchingGrid.length + ' artículos';
              } else {
                gridCountLabel.textContent = totalMatches === 1
                  ? '1 resultado encontrado'
                  : totalMatches + ' resultados encontrados';
              }
            }
          }

          // 4. Botón limpiar búsqueda
          if (state.query.trim().length > 0) {
            searchClearBtn.classList.remove('is-hidden');
          } else {
            searchClearBtn.classList.add('is-hidden');
          }

          // 5. Anuncio accesible (aria-live="polite")
          if (!filtering) {
            searchStatus.innerHTML = 'Explorá <strong>' + totalCatalogCount + ' publicaciones</strong> entre guías ejecutivas y herramientas interactivas.';
          } else if (totalMatches === 0) {
            searchStatus.textContent = 'No se encontraron artículos para tu filtro actual.';
          } else {
            var labelNoun = state.onlyTools
              ? (totalMatches === 1 ? 'herramienta interactiva' : 'herramientas interactivas')
              : (totalMatches === 1 ? 'artículo' : 'artículos');
            var contextParts = [];
            if (state.category !== 'Todos') {
              contextParts.push('en ' + state.category);
            }
            if (state.query.trim() !== '') {
              contextParts.push('para "' + state.query.trim() + '"');
            }
            var suffix = contextParts.length > 0 ? ' ' + contextParts.join(' ') : '';
            searchStatus.innerHTML = '<span class="search-status-positive">' + totalMatches + ' ' + labelNoun + '</span>' + escapeHtml(suffix) + '.';
          }
        }

        function escapeHtml(text) {
          var div = document.createElement('div');
          div.textContent = text;
          return div.innerHTML;
        }

        // Eventos: Pills de categoría
        filterPills.forEach(function (pill) {
          pill.addEventListener('click', function () {
            var nextCategory = pill.getAttribute('data-filter') || 'Todos';
            state.category = nextCategory;
            state.visibleLimit = PAGE_SIZE;

            filterPills.forEach(function (btn) {
              var isSelected = btn === pill;
              btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
            });

            render();
          });
        });

        // Evento: Toggle independiente "Solo herramientas interactivas"
        toolToggle.addEventListener('click', function () {
          state.onlyTools = !state.onlyTools;
          state.visibleLimit = PAGE_SIZE;
          toolToggle.setAttribute('aria-checked', state.onlyTools ? 'true' : 'false');
          render();
        });

        // Eventos: Buscador client-side
        searchInput.addEventListener('input', function () {
          state.query = searchInput.value;
          state.visibleLimit = PAGE_SIZE;
          render();
        });

        searchInput.addEventListener('keydown', function (event) {
          if (event.key === 'Escape' && state.query !== '') {
            searchInput.value = '';
            state.query = '';
            state.visibleLimit = PAGE_SIZE;
            render();
          }
        });

        searchClearBtn.addEventListener('click', function () {
          searchInput.value = '';
          state.query = '';
          state.visibleLimit = PAGE_SIZE;
          render();
          searchInput.focus();
        });

        // Evento: Botón "Ver más artículos" (+9 por clic)
        loadMoreBtn.addEventListener('click', function () {
          state.visibleLimit += PAGE_SIZE;
          render();
        });

        // Evento: Reset desde estado vacío
        resetFiltersBtn.addEventListener('click', function () {
          state.category = 'Todos';
          state.onlyTools = false;
          state.query = '';
          state.visibleLimit = PAGE_SIZE;

          searchInput.value = '';
          toolToggle.setAttribute('aria-checked', 'false');
          filterPills.forEach(function (btn) {
            var isTodos = btn.getAttribute('data-filter') === 'Todos';
            btn.setAttribute('aria-pressed', isTodos ? 'true' : 'false');
          });

          render();
          searchInput.focus();
        });

        // Render inicial (aplica corte de 9 tarjetas manteniendo todo el HTML indexable)
        render();
      } catch (err) {
        // Fallback seguro: si falla JS, todos los artículos siguen visibles en el HTML estático
        if (window.console && typeof window.console.error === 'function') {
          window.console.error('Error al inicializar los filtros del blog:', err);
        }
      }
    })();
  