(function () {
    const store = window.L2WikiStore;

    if (!store) {
        console.error('L2WikiStore is not available.');
        return;
    }

    const state = {
        activePanel: 'dashboard',
        editingArticleId: '',
        editingSectionId: '',
        articleSearch: '',
        articleSectionFilter: '',
        database: store.getDatabase(),
        backups: [],
        adminUsername: window.L2WikiAdminSession?.username || 'admin',
        contactsRowSeed: 0,
    };

    const elements = {
        panelButtons: Array.from(document.querySelectorAll('[data-panel-button]')),
        panels: Array.from(document.querySelectorAll('.admin-panel')),
        sidebarSections: document.getElementById('adminSidebarSections'),
        sidebarCount: document.getElementById('adminSidebarCount'),
        updatedAt: document.getElementById('adminUpdatedAt'),
        stats: document.getElementById('adminStats'),
        dashboardSections: document.getElementById('adminDashboardSections'),
        dashboardArticles: document.getElementById('adminDashboardArticles'),
        articleSearchInput: document.getElementById('articleSearchInput'),
        articleSectionFilter: document.getElementById('articleSectionFilter'),
        articleList: document.getElementById('articleList'),
        articleForm: document.getElementById('articleForm'),
        articleFormTitle: document.getElementById('articleFormTitle'),
        articleId: document.getElementById('articleId'),
        articleOrder: document.getElementById('articleOrder'),
        articleTitle: document.getElementById('articleTitle'),
        articleSection: document.getElementById('articleSection'),
        articleGroup: document.getElementById('articleGroup'),
        articleEyebrow: document.getElementById('articleEyebrow'),
        articleLayout: document.getElementById('articleLayout'),
        articleSummary: document.getElementById('articleSummary'),
        articleMeta: document.getElementById('articleMeta'),
        articleAliases: document.getElementById('articleAliases'),
        articleIntro: document.getElementById('articleIntro'),
        articleChecklist: document.getElementById('articleChecklist'),
        articleSteps: document.getElementById('articleSteps'),
        articleRewards: document.getElementById('articleRewards'),
        articleTips: document.getElementById('articleTips'),
        articleRelated: document.getElementById('articleRelated'),
        articleSidebarFacts: document.getElementById('articleSidebarFacts'),
        articleBlocks: document.getElementById('articleBlocks'),
        articleQuestGuide: document.getElementById('articleQuestGuide'),
        articleSourceUrl: document.getElementById('articleSourceUrl'),
        articleSourceArchivedAt: document.getElementById('articleSourceArchivedAt'),
        articleSourcePath: document.getElementById('articleSourcePath'),
        articleSourceSnapshot: document.getElementById('articleSourceSnapshot'),
        articleSourceType: document.getElementById('articleSourceType'),
        articleResetButton: document.getElementById('articleResetButton'),
        newArticleButton: document.getElementById('adminNewArticleButton'),
        sectionList: document.getElementById('sectionList'),
        sectionForm: document.getElementById('sectionForm'),
        sectionFormTitle: document.getElementById('sectionFormTitle'),
        sectionId: document.getElementById('sectionId'),
        sectionOrder: document.getElementById('sectionOrder'),
        sectionTitle: document.getElementById('sectionTitle'),
        sectionDescription: document.getElementById('sectionDescription'),
        sectionStats: document.getElementById('sectionStats'),
        sectionGroups: document.getElementById('sectionGroups'),
        sectionLandingLayout: document.getElementById('sectionLandingLayout'),
        sectionLandingSidebarFacts: document.getElementById('sectionLandingSidebarFacts'),
        sectionLandingBlocks: document.getElementById('sectionLandingBlocks'),
        sectionCatalogColumns: document.getElementById('sectionCatalogColumns'),
        sectionCatalogRows: document.getElementById('sectionCatalogRows'),
        sectionResetButton: document.getElementById('sectionResetButton'),
        newSectionButton: document.getElementById('adminNewSectionButton'),
        siteForm: document.getElementById('siteForm'),
        siteName: document.getElementById('siteName'),
        siteSubtitle: document.getElementById('siteSubtitle'),
        siteAds: document.getElementById('siteAds'),
        securityForm: document.getElementById('securityForm'),
        securityUsername: document.getElementById('securityUsername'),
        securityCurrentPassword: document.getElementById('securityCurrentPassword'),
        securityNewPassword: document.getElementById('securityNewPassword'),
        securityConfirmPassword: document.getElementById('securityConfirmPassword'),
        contactsBuilderForm: document.getElementById('contactsBuilderForm'),
        contactsTitle: document.getElementById('contactsTitle'),
        contactsEyebrow: document.getElementById('contactsEyebrow'),
        contactsSummary: document.getElementById('contactsSummary'),
        contactsIntroTitle: document.getElementById('contactsIntroTitle'),
        contactsIntroParagraphs: document.getElementById('contactsIntroParagraphs'),
        contactsTableTitle: document.getElementById('contactsTableTitle'),
        contactsRows: document.getElementById('contactsRows'),
        contactsAddRowButton: document.getElementById('contactsAddRowButton'),
        exportButton: document.getElementById('adminExportButton'),
        importInput: document.getElementById('adminImportInput'),
        resetButton: document.getElementById('adminResetButton'),
        backupInfo: document.getElementById('backupInfo'),
        toast: document.getElementById('adminToast'),
    };

    let toastTimer = null;

    const escapeHtml = (value = '') =>
        String(value)
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');

    const formatDate = (value) => {
        if (!value) {
            return '--';
        }

        try {
            return new Intl.DateTimeFormat('ru-RU', {
                dateStyle: 'medium',
                timeStyle: 'short',
            }).format(new Date(value));
        } catch (error) {
            return value;
        }
    };

    const formatSize = (value) => {
        const numeric = Number(value);

        if (!Number.isFinite(numeric) || numeric <= 0) {
            return '0 B';
        }

        if (numeric < 1024) {
            return `${numeric} B`;
        }

        if (numeric < 1024 * 1024) {
            return `${(numeric / 1024).toFixed(1)} KB`;
        }

        return `${(numeric / (1024 * 1024)).toFixed(1)} MB`;
    };

    const sortByOrder = (left, right) => {
        const leftOrder = Number.isFinite(Number(left?.order)) ? Number(left.order) : 9999;
        const rightOrder = Number.isFinite(Number(right?.order)) ? Number(right.order) : 9999;

        if (leftOrder !== rightOrder) {
            return leftOrder - rightOrder;
        }

        return String(left?.title || left?.label || '').localeCompare(String(right?.title || right?.label || ''), 'ru');
    };

    const showToast = (message, type = 'success') => {
        if (!elements.toast) {
            return;
        }

        elements.toast.textContent = message;
        elements.toast.className = `admin-toast is-visible ${type === 'error' ? 'is-error' : 'is-success'}`;

        if (toastTimer) {
            window.clearTimeout(toastTimer);
        }

        toastTimer = window.setTimeout(() => {
            elements.toast.className = 'admin-toast';
        }, 2800);
    };

    const api = async (url, options = {}) => {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {}),
            },
            credentials: 'same-origin',
            ...options,
        });

        const text = await response.text();
        let payload = null;

        if (text) {
            try {
                payload = JSON.parse(text);
            } catch (error) {
                payload = text;
            }
        }

        if (response.status === 401) {
            window.location.href = '/admin.html?unauthorized=1';
            throw new Error('Требуется повторный вход в админ-панель.');
        }

        if (!response.ok) {
            const message =
                (payload && typeof payload === 'object' && payload.error) ||
                (typeof payload === 'string' && payload) ||
                `Request failed with status ${response.status}`;
            throw new Error(message);
        }

        return payload;
    };

    const parseLines = (value) =>
        String(value || '')
            .split('\n')
            .map((item) => item.trim())
            .filter(Boolean);

    const serializeLines = (items = []) =>
        (Array.isArray(items) ? items : [])
            .map((item) => String(item || '').trim())
            .filter(Boolean)
            .join('\n');

    const parseMeta = (value) =>
        parseLines(value)
            .map((line) => {
                const parts = line.split('|').map((item) => item.trim());

                if (parts.length < 2) {
                    return null;
                }

                return {
                    label: parts[0],
                    value: parts.slice(1).join(' | '),
                };
            })
            .filter(Boolean);

    const serializeMeta = (items = []) =>
        (Array.isArray(items) ? items : [])
            .map((item) => {
                const label = String(item?.label || '').trim();
                const value = String(item?.value || '').trim();
                return label && value ? `${label} | ${value}` : '';
            })
            .filter(Boolean)
            .join('\n');

    const parseGroups = (value) =>
        parseLines(value)
            .map((line, index) => {
                const parts = line.split('|').map((item) => item.trim());

                if (parts.length < 2) {
                    return null;
                }

                return {
                    id: parts[0],
                    label: parts[1] || parts[0],
                    description: parts.slice(2).join(' | '),
                    order: index,
                };
            })
            .filter(Boolean);

    const serializeGroups = (groups = []) =>
        (Array.isArray(groups) ? groups : [])
            .map((group) => `${group.id} | ${group.label} | ${group.description || ''}`.trim())
            .join('\n');

    const parseRelated = (value) =>
        String(value || '')
            .split(/[\n,]/)
            .map((item) => item.trim())
            .filter(Boolean);

    const normalizeIdLike = (value, fallback = 'item') => {
        const normalized = String(value || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9\u0400-\u04ff]+/g, '-')
            .replace(/^-+|-+$/g, '');

        return normalized || fallback;
    };

    const parseJsonField = (value, fieldName) => {
        const trimmed = String(value || '').trim();

        if (!trimmed) {
            return [];
        }

        try {
            return JSON.parse(trimmed);
        } catch (error) {
            throw new Error(`Поле "${fieldName}" содержит невалидный JSON.`);
        }
    };

    const stringifyJson = (value) => JSON.stringify(value || [], null, 2);

    const buildQuestGuideBlock = (value) => {
        if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) {
            return null;
        }

        return {
            id: 'quest-guide',
            type: 'questGuide',
            title: '',
            ...value,
        };
    };

    const createContactRowMarkup = (row = {}, index = 0) => `
        <article class="admin-contact-row" data-contact-row data-row-key="${escapeHtml(row.key || `contact-${index + 1}`)}">
            <div class="admin-contact-row__head">
                <h4 class="admin-contact-row__title">Канал ${index + 1}</h4>
                <button class="admin-button admin-button--ghost admin-button--small" type="button" data-remove-contact-row>Удалить</button>
            </div>
            <div class="admin-form__grid admin-form__grid--two">
                <label class="admin-field">
                    <span>Направление</span>
                    <input type="text" data-contact-field="direction" value="${escapeHtml(row.direction || '')}" placeholder="Поддержка" />
                </label>
                <label class="admin-field">
                    <span>Контакт</span>
                    <input type="text" data-contact-field="person" value="${escapeHtml(row.person || '')}" placeholder="Администратор сайта" />
                </label>
            </div>
            <div class="admin-form__grid admin-form__grid--two">
                <label class="admin-field">
                    <span>Подпись кнопки / ссылки</span>
                    <input type="text" data-contact-field="channel" value="${escapeHtml(row.channel || '')}" placeholder="contact@site.ru" />
                </label>
                <label class="admin-field">
                    <span>Ссылка</span>
                    <input type="text" data-contact-field="href" value="${escapeHtml(row.href || '')}" placeholder="mailto:contact@site.ru или https://t.me/..." />
                </label>
            </div>
            <label class="admin-field">
                <span>Комментарий</span>
                <textarea rows="3" data-contact-field="note" placeholder="Короткое пояснение для этого канала.">${escapeHtml(row.note || '')}</textarea>
            </label>
        </article>
    `;

    const getDefaultContactsArticle = () => ({
        id: 'contacts',
        section: 'misc',
        group: 'contacts',
        title: 'Контакты',
        eyebrow: 'Контакты',
        summary: 'Свяжитесь с нами по вопросам контента, правок, технических ошибок и сотрудничества.',
        order: 0,
        layout: 'contacts-page',
        aliases: ['contact', 'contacts-page', 'svyaz'],
        blocks: [
            {
                id: 'contacts-intro',
                type: 'prose',
                title: 'Связь с нами',
                paragraphs: [
                    'Выберите удобный канал связи и напишите нам по вопросам контента, правок, сотрудничества или технических ошибок на сайте.',
                    'Все карточки ниже можно менять прямо из отдельного конструктора в админ-панели.',
                ],
            },
            {
                id: 'contacts-table',
                type: 'table',
                title: 'Каналы связи',
                columns: [
                    { key: 'direction', label: 'Направление' },
                    { key: 'person', label: 'Контакт' },
                    { key: 'channel', label: 'Канал связи' },
                    { key: 'note', label: 'Комментарий' },
                ],
                rows: [
                    {
                        id: 'contacts-support-email',
                        cells: [
                            { value: 'Поддержка' },
                            { value: 'Администратор сайта' },
                            { value: 'contact@lwiki.su', href: 'mailto:contact@lwiki.su' },
                            { value: 'Вопросы по ошибкам, контенту и наполнению страниц' },
                        ],
                    },
                    {
                        id: 'contacts-telegram',
                        cells: [
                            { value: 'Telegram' },
                            { value: 'L2Wiki Support' },
                            { value: 'https://t.me/lwiki_support', href: 'https://t.me/lwiki_support' },
                            { value: 'Быстрая связь по текущим вопросам и согласованиям' },
                        ],
                    },
                ],
                compact: false,
            },
        ],
    });

    const parseContactsArticle = (article) => {
        const source = article || getDefaultContactsArticle();
        const introBlock = (source.blocks || []).find((block) => block?.id === 'contacts-intro' || block?.type === 'prose');
        const tableBlock = (source.blocks || []).find((block) => block?.id === 'contacts-table' || block?.type === 'table');

        return {
            title: source.title || 'Контакты',
            eyebrow: source.eyebrow || 'Контакты',
            summary: source.summary || '',
            introTitle: introBlock?.title || 'Связь с нами',
            introParagraphs: Array.isArray(introBlock?.paragraphs) ? introBlock.paragraphs : [],
            tableTitle: tableBlock?.title || 'Каналы связи',
            rows: (tableBlock?.rows || []).map((row, index) => ({
                key: row.id || `contact-${index + 1}`,
                direction: row?.cells?.[0]?.value || '',
                person: row?.cells?.[1]?.value || '',
                channel: row?.cells?.[2]?.value || '',
                href: row?.cells?.[2]?.href || '',
                note: row?.cells?.[3]?.value || '',
            })),
        };
    };

    const renderContactsRows = (rows = []) => {
        if (!elements.contactsRows) {
            return;
        }

        const safeRows = rows.length ? rows : [{ key: `contact-${++state.contactsRowSeed}` }];
        elements.contactsRows.innerHTML = safeRows.map((row, index) => createContactRowMarkup(row, index)).join('');
        renumberContactRows();
    };

    const renumberContactRows = () => {
        if (!elements.contactsRows) {
            return;
        }

        Array.from(elements.contactsRows.querySelectorAll('[data-contact-row]')).forEach((row, index) => {
            const title = row.querySelector('.admin-contact-row__title');

            if (title) {
                title.textContent = `Канал ${index + 1}`;
            }
        });
    };

    const appendContactsRow = (row = {}) => {
        if (!elements.contactsRows) {
            return;
        }

        state.contactsRowSeed += 1;
        elements.contactsRows.insertAdjacentHTML(
            'beforeend',
            createContactRowMarkup(
                {
                    key: row.key || `contact-${state.contactsRowSeed}`,
                    direction: row.direction || '',
                    person: row.person || '',
                    channel: row.channel || '',
                    href: row.href || '',
                    note: row.note || '',
                },
                elements.contactsRows.querySelectorAll('[data-contact-row]').length
            )
        );
        renumberContactRows();
    };

    const fillContactsBuilder = () => {
        if (!elements.contactsBuilderForm) {
            return;
        }

        const parsed = parseContactsArticle(getDatabase().articles?.contacts);
        elements.contactsTitle.value = parsed.title;
        elements.contactsEyebrow.value = parsed.eyebrow;
        elements.contactsSummary.value = parsed.summary;
        elements.contactsIntroTitle.value = parsed.introTitle;
        elements.contactsIntroParagraphs.value = serializeLines(parsed.introParagraphs);
        elements.contactsTableTitle.value = parsed.tableTitle;
        state.contactsRowSeed = Math.max(state.contactsRowSeed, parsed.rows.length);
        renderContactsRows(parsed.rows);
    };

    const readContactsBuilder = () => {
        const rows = Array.from(elements.contactsRows?.querySelectorAll('[data-contact-row]') || [])
            .map((row, index) => {
                const readField = (name) => row.querySelector(`[data-contact-field="${name}"]`)?.value?.trim() || '';
                return {
                    key: row.dataset.rowKey || `contact-${index + 1}`,
                    direction: readField('direction'),
                    person: readField('person'),
                    channel: readField('channel'),
                    href: readField('href'),
                    note: readField('note'),
                };
            })
            .filter((row) => row.direction || row.person || row.channel || row.href || row.note);

        if (!rows.length) {
            throw new Error('Добавьте хотя бы один канал связи для страницы контактов.');
        }

        const title = String(elements.contactsTitle?.value || '').trim() || 'Контакты';
        const eyebrow = String(elements.contactsEyebrow?.value || '').trim() || 'Контакты';
        const summary = String(elements.contactsSummary?.value || '').trim();
        const introTitle = String(elements.contactsIntroTitle?.value || '').trim() || 'Связь с нами';
        const introParagraphs = parseLines(elements.contactsIntroParagraphs?.value || '');
        const tableTitle = String(elements.contactsTableTitle?.value || '').trim() || 'Каналы связи';

        return {
            id: 'contacts',
            section: 'misc',
            group: 'contacts',
            title,
            eyebrow,
            summary,
            order: 0,
            layout: 'contacts-page',
            aliases: ['contact', 'contacts-page', 'svyaz'],
            meta: [],
            intro: [],
            checklist: [],
            steps: [],
            rewards: [],
            tips: [],
            related: [],
            sidebarFacts: [],
            blocks: [
                {
                    id: 'contacts-intro',
                    type: 'prose',
                    title: introTitle,
                    paragraphs: introParagraphs.length
                        ? introParagraphs
                        : ['Выберите удобный канал связи и напишите нам по вопросам контента, правок, сотрудничества или технических ошибок на сайте.'],
                },
                {
                    id: 'contacts-table',
                    type: 'table',
                    title: tableTitle,
                    columns: [
                        { key: 'direction', label: 'Направление' },
                        { key: 'person', label: 'Контакт' },
                        { key: 'channel', label: 'Канал связи' },
                        { key: 'note', label: 'Комментарий' },
                    ],
                    rows: rows.map((row, index) => ({
                        id: `contacts-${normalizeIdLike(`${row.direction}-${row.person}-${row.channel}`, `row-${index + 1}`)}`,
                        cells: [
                            { value: row.direction || 'Контакт' },
                            { value: row.person || 'Без имени' },
                            { value: row.channel || row.href || 'Открыть канал', href: row.href || '' },
                            { value: row.note || '' },
                        ],
                    })),
                    compact: false,
                },
            ],
        };
    };

    const downloadFile = (fileName, text) => {
        const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const getDatabase = () => state.database || store.getDatabase();
    const cloneDatabase = () => store.normalizeDatabase(JSON.parse(JSON.stringify(getDatabase() || {})));
    const getSections = () => Object.values(getDatabase().sections || {}).sort(sortByOrder);
    const getArticles = () => Object.values(getDatabase().articles || {}).sort(sortByOrder);
    const getSectionTitle = (sectionId) => getDatabase().sections?.[sectionId]?.title || sectionId || 'Без раздела';
    const getGroupLabel = (sectionId, groupId) =>
        getDatabase().sections?.[sectionId]?.groups?.find((group) => group.id === groupId)?.label || groupId || 'Без группы';

    const switchPanel = (panelName) => {
        state.activePanel = panelName;

        elements.panelButtons.forEach((button) => {
            button.classList.toggle('is-active', button.dataset.panelButton === panelName);
        });

        elements.panels.forEach((panel) => {
            panel.classList.toggle('is-active', panel.dataset.panel === panelName);
        });
    };

    const syncStoreSnapshot = (database) => {
        try {
            store.importFromJson(JSON.stringify(database));
        } catch (error) {
            console.warn('[Admin] Failed to sync store snapshot:', error);
        }
    };

    const applyDatabase = (database) => {
        state.database = store.normalizeDatabase(database || {});
        syncStoreSnapshot(state.database);
    };

    const populateGroupSelect = (sectionId, selectedGroupId = '') => {
        const section = getDatabase().sections?.[sectionId];
        const groups = [...(section?.groups || [])].sort(sortByOrder);

        elements.articleGroup.innerHTML = groups
            .map((group) => `<option value="${escapeHtml(group.id)}">${escapeHtml(group.label)}</option>`)
            .join('');

        if (selectedGroupId && groups.some((group) => group.id === selectedGroupId)) {
            elements.articleGroup.value = selectedGroupId;
            return;
        }

        if (groups[0]) {
            elements.articleGroup.value = groups[0].id;
        }
    };

    const populateSectionSelects = () => {
        const sections = getSections();
        const filterOptions = ['<option value="">Все разделы</option>']
            .concat(sections.map((section) => `<option value="${escapeHtml(section.id)}">${escapeHtml(section.title)}</option>`))
            .join('');

        elements.articleSectionFilter.innerHTML = filterOptions;
        elements.articleSectionFilter.value = state.articleSectionFilter;
        elements.articleSection.innerHTML = sections
            .map((section) => `<option value="${escapeHtml(section.id)}">${escapeHtml(section.title)}</option>`)
            .join('');

        if (state.editingArticleId && getDatabase().articles[state.editingArticleId]) {
            const article = getDatabase().articles[state.editingArticleId];
            elements.articleSection.value = article.section;
            populateGroupSelect(article.section, article.group);
            return;
        }

        if (!elements.articleSection.value && sections[0]) {
            elements.articleSection.value = sections[0].id;
        }

        populateGroupSelect(elements.articleSection.value, elements.articleGroup.value);
    };

    const renderStats = () => {
        const database = getDatabase();
        const sections = getSections();
        const articles = getArticles();
        const blockCount = articles.reduce((total, article) => total + (article.blocks?.length || 0), 0);
        const catalogRowCount = sections.reduce((total, section) => total + (section.catalogRows?.length || 0), 0);

        elements.updatedAt.textContent = `Последняя публикация: ${formatDate(database.updatedAt)}`;
        elements.stats.innerHTML = [
            { label: 'Разделов', value: sections.length },
            { label: 'Статей', value: articles.length },
            { label: 'Rich-блоков', value: blockCount },
            { label: 'Строк каталога', value: catalogRowCount },
        ]
            .map(
                (item) => `
                    <article class="admin-stat">
                        <span class="admin-stat__label">${escapeHtml(item.label)}</span>
                        <strong class="admin-stat__value">${escapeHtml(item.value)}</strong>
                    </article>
                `
            )
            .join('');
    };

    const renderSidebarSections = () => {
        const database = getDatabase();
        const sections = getSections();
        elements.sidebarCount.textContent = String(sections.length);
        elements.sidebarSections.innerHTML = sections
            .map((section) => {
                const articleCount = Object.values(database.articles || {}).filter((article) => article.section === section.id).length;
                return `
                    <button class="admin-sidebar__item" type="button" data-edit-section="${escapeHtml(section.id)}">
                        <strong>${escapeHtml(section.title)}</strong>
                        <span>${articleCount} материалов</span>
                    </button>
                `;
            })
            .join('');
    };

    const renderDashboard = () => {
        const sections = getSections();
        const articles = getArticles();

        elements.dashboardSections.innerHTML = sections
            .map((section) => {
                const articleCount = articles.filter((article) => article.section === section.id).length;
                return `
                    <article class="admin-item">
                        <div class="admin-item__head">
                            <div>
                                <h3 class="admin-item__title">${escapeHtml(section.title)}</h3>
                                <div class="admin-item__meta">
                                    <span class="admin-chip">ID: ${escapeHtml(section.id)}</span>
                                    <span class="admin-chip">${articleCount} материалов</span>
                                    <span class="admin-chip">${section.catalogRows?.length || 0} строк каталога</span>
                                </div>
                            </div>
                            <div class="admin-item__actions">
                                <button class="admin-button admin-button--ghost" type="button" data-open-panel="sections" data-edit-section="${escapeHtml(section.id)}">Редактировать</button>
                            </div>
                        </div>
                        <p class="admin-item__summary">${escapeHtml(section.description || 'Описание пока не добавлено.')}</p>
                        <div class="admin-group-list">
                            ${(section.groups || [])
                                .map(
                                    (group) =>
                                        `<span><strong>${escapeHtml(group.label)}</strong> ${escapeHtml(group.description || '')}</span>`
                                )
                                .join('')}
                        </div>
                    </article>
                `;
            })
            .join('');

        elements.dashboardArticles.innerHTML = articles
            .slice(0, 10)
            .map(
                (article) => `
                    <article class="admin-item">
                        <div class="admin-item__head">
                            <div>
                                <h3 class="admin-item__title">${escapeHtml(article.title)}</h3>
                                <div class="admin-item__meta">
                                    <span class="admin-chip">${escapeHtml(getSectionTitle(article.section))}</span>
                                    <span class="admin-chip">${escapeHtml(getGroupLabel(article.section, article.group))}</span>
                                    <span class="admin-chip">${article.blocks?.length || 0} blocks</span>
                                </div>
                            </div>
                            <div class="admin-item__actions">
                                <a class="admin-button admin-button--ghost" href="/pages/article.html?article=${encodeURIComponent(article.id)}" target="_blank" rel="noreferrer">Открыть</a>
                                <button class="admin-button admin-button--ghost" type="button" data-open-panel="articles" data-edit-article="${escapeHtml(article.id)}">Редактировать</button>
                            </div>
                        </div>
                        <p class="admin-item__summary">${escapeHtml(article.summary || 'Краткое описание пока не заполнено.')}</p>
                    </article>
                `
            )
            .join('');
    };

    const renderArticleList = () => {
        const searchTerm = state.articleSearch.trim().toLowerCase();
        const articles = getArticles().filter((article) => {
            if (state.articleSectionFilter && article.section !== state.articleSectionFilter) {
                return false;
            }

            if (!searchTerm) {
                return true;
            }

            const haystack = [
                article.id,
                article.title,
                article.summary,
                article.eyebrow,
                article.section,
                article.group,
                ...(article.aliases || []),
                ...(article.meta || []).flatMap((item) => [item.label, item.value]),
                ...(article.sidebarFacts || []).flatMap((item) => [item.label, item.value]),
            ]
                .join(' ')
                .toLowerCase();

            return haystack.includes(searchTerm);
        });

        if (!articles.length) {
            elements.articleList.innerHTML = '<div class="admin-empty">По этому фильтру ничего не найдено.</div>';
            return;
        }

        elements.articleList.innerHTML = articles
            .map(
                (article) => `
                    <article class="admin-item ${state.editingArticleId === article.id ? 'is-selected' : ''}">
                        <div class="admin-item__head">
                            <div>
                                <h3 class="admin-item__title">${escapeHtml(article.title)}</h3>
                                <div class="admin-item__meta">
                                    <span class="admin-chip">ID: ${escapeHtml(article.id)}</span>
                                    <span class="admin-chip">${escapeHtml(getSectionTitle(article.section))}</span>
                                    <span class="admin-chip">${escapeHtml(getGroupLabel(article.section, article.group))}</span>
                                    <span class="admin-chip">${article.blocks?.length || 0} blocks</span>
                                </div>
                            </div>
                            <div class="admin-item__actions">
                                <a class="admin-button admin-button--ghost" href="/pages/article.html?article=${encodeURIComponent(article.id)}" target="_blank" rel="noreferrer">Открыть</a>
                                <button class="admin-button admin-button--ghost" type="button" data-edit-article="${escapeHtml(article.id)}">Редактировать</button>
                                <button class="admin-button admin-button--danger" type="button" data-delete-article="${escapeHtml(article.id)}">Удалить</button>
                            </div>
                        </div>
                        <p class="admin-item__summary">${escapeHtml(article.summary || 'Краткое описание пока не заполнено.')}</p>
                    </article>
                `
            )
            .join('');
    };

    const renderSectionList = () => {
        const database = getDatabase();
        const sections = getSections();

        if (!sections.length) {
            elements.sectionList.innerHTML = '<div class="admin-empty">Разделов пока нет.</div>';
            return;
        }

        elements.sectionList.innerHTML = sections
            .map((section) => {
                const articleCount = Object.values(database.articles || {}).filter((article) => article.section === section.id).length;
                return `
                    <article class="admin-item ${state.editingSectionId === section.id ? 'is-selected' : ''}">
                        <div class="admin-item__head">
                            <div>
                                <h3 class="admin-item__title">${escapeHtml(section.title)}</h3>
                                <div class="admin-item__meta">
                                    <span class="admin-chip">ID: ${escapeHtml(section.id)}</span>
                                    <span class="admin-chip">${articleCount} материалов</span>
                                    <span class="admin-chip">${section.groups?.length || 0} групп</span>
                                    <span class="admin-chip">${section.catalogRows?.length || 0} строк каталога</span>
                                </div>
                            </div>
                            <div class="admin-item__actions">
                                <a class="admin-button admin-button--ghost" href="/pages/section.html?section=${encodeURIComponent(section.id)}" target="_blank" rel="noreferrer">Открыть</a>
                                <button class="admin-button admin-button--ghost" type="button" data-edit-section="${escapeHtml(section.id)}">Редактировать</button>
                                <button class="admin-button admin-button--danger" type="button" data-delete-section="${escapeHtml(section.id)}">Удалить</button>
                            </div>
                        </div>
                        <p class="admin-item__summary">${escapeHtml(section.description || 'Описание раздела пока не заполнено.')}</p>
                    </article>
                `;
            })
            .join('');
    };

    const renderBackups = () => {
        const database = getDatabase();
        const items = [
            `
                <article class="admin-item">
                    <div class="admin-item__head">
                        <div>
                            <h3 class="admin-item__title">Canonical snapshot</h3>
                            <div class="admin-item__meta">
                                <span class="admin-chip">${Object.keys(database.sections || {}).length} разделов</span>
                                <span class="admin-chip">${Object.keys(database.articles || {}).length} статей</span>
                                <span class="admin-chip">Обновлено: ${escapeHtml(formatDate(database.updatedAt))}</span>
                            </div>
                        </div>
                        <div class="admin-item__actions">
                            <a class="admin-button admin-button--ghost" href="/data/canonical/l2wiki-canonical.json" target="_blank" rel="noreferrer">Открыть JSON</a>
                            <a class="admin-button admin-button--ghost" href="/assets/js/static-data.js" target="_blank" rel="noreferrer">Открыть static-data</a>
                        </div>
                    </div>
                    <p class="admin-item__summary">Публичный сайт читает статический seed из canonical-снимка и не зависит от localStorage.</p>
                </article>
            `,
        ];

        if (!state.backups.length) {
            items.push('<div class="admin-empty">Автобэкапы появятся после первой публикации через новую схему.</div>');
        } else {
            state.backups.slice(0, 12).forEach((backup) => {
                const relativePath = `/data/backups/${encodeURIComponent(backup.fileName)}`;
                items.push(`
                    <article class="admin-item">
                        <div class="admin-item__head">
                            <div>
                                <h3 class="admin-item__title">${escapeHtml(backup.fileName)}</h3>
                                <div class="admin-item__meta">
                                    <span class="admin-chip">${escapeHtml(formatDate(backup.updatedAt))}</span>
                                    <span class="admin-chip">${escapeHtml(formatSize(backup.size))}</span>
                                </div>
                            </div>
                            <div class="admin-item__actions">
                                <a class="admin-button admin-button--ghost" href="${relativePath}" target="_blank" rel="noreferrer">Скачать</a>
                            </div>
                        </div>
                    </article>
                `);
            });
        }

        elements.backupInfo.innerHTML = items.join('');
    };

    const renderAll = () => {
        renderStats();
        renderSidebarSections();
        renderDashboard();
        populateSectionSelects();
        renderArticleList();
        renderSectionList();
        renderBackups();
        fillContactsBuilder();
        elements.siteName.value = getDatabase().site?.name || '';
        elements.siteSubtitle.value = getDatabase().site?.subtitle || '';
        elements.siteAds.value = stringifyJson(getDatabase().site?.ads || {});
        if (elements.securityUsername) {
            elements.securityUsername.value = state.adminUsername || window.L2WikiAdminSession?.username || 'admin';
        }
        switchPanel(state.activePanel);
    };

    const resetArticleForm = () => {
        state.editingArticleId = '';
        elements.articleForm.reset();
        elements.articleFormTitle.textContent = 'Новая статья';
        elements.articleId.readOnly = false;
        elements.articleId.value = '';
        elements.articleOrder.value = '9999';
        elements.articleLayout.value = '';
        elements.articleBlocks.value = '';
        elements.articleSidebarFacts.value = '';
        elements.articleAliases.value = '';
        elements.articleRelated.value = '';
        elements.articleMeta.value = '';
        elements.articleQuestGuide.value = '';
        elements.articleIntro.value = '';
        elements.articleChecklist.value = '';
        elements.articleSteps.value = '';
        elements.articleRewards.value = '';
        elements.articleTips.value = '';
        elements.articleSourceUrl.value = '';
        elements.articleSourceArchivedAt.value = '';
        elements.articleSourcePath.value = '';
        elements.articleSourceSnapshot.value = '';
        elements.articleSourceType.value = '';
        populateSectionSelects();
        renderArticleList();
    };

    const fillArticleForm = (articleId) => {
        const article = getDatabase().articles?.[articleId];

        if (!article) {
            return;
        }

        state.editingArticleId = articleId;
        elements.articleFormTitle.textContent = `Редактирование: ${article.title}`;
        elements.articleId.readOnly = true;
        elements.articleId.value = article.id;
        elements.articleOrder.value = article.order ?? 9999;
        elements.articleTitle.value = article.title || '';
        elements.articleSection.value = article.section || '';
        populateGroupSelect(article.section, article.group);
        elements.articleEyebrow.value = article.eyebrow || '';
        elements.articleLayout.value = article.layout || '';
        elements.articleSummary.value = article.summary || '';
        elements.articleMeta.value = serializeMeta(article.meta);
        elements.articleAliases.value = serializeLines(article.aliases);
        elements.articleIntro.value = serializeLines(article.intro);
        elements.articleChecklist.value = serializeLines(article.checklist);
        elements.articleSteps.value = serializeLines(article.steps);
        elements.articleRewards.value = serializeLines(article.rewards);
        elements.articleTips.value = serializeLines(article.tips);
        elements.articleRelated.value = serializeLines(article.related);
        elements.articleSidebarFacts.value = serializeMeta(article.sidebarFacts);
        elements.articleBlocks.value = stringifyJson(article.blocks);
        elements.articleQuestGuide.value = article.blocks?.find((block) => block.type === 'questGuide')
            ? stringifyJson(article.blocks.find((block) => block.type === 'questGuide'))
            : '';
        elements.articleSourceUrl.value = article.source?.url || '';
        elements.articleSourceArchivedAt.value = article.source?.archivedAt || '';
        elements.articleSourcePath.value = article.source?.path || '';
        elements.articleSourceSnapshot.value = article.source?.snapshot || '';
        elements.articleSourceType.value = article.source?.sourceType || '';
        renderArticleList();
        switchPanel('articles');
    };

    const resetSectionForm = () => {
        state.editingSectionId = '';
        elements.sectionForm.reset();
        elements.sectionFormTitle.textContent = 'Новый раздел';
        elements.sectionId.readOnly = false;
        elements.sectionId.value = '';
        elements.sectionOrder.value = '9999';
        elements.sectionStats.value = '';
        elements.sectionGroups.value = '';
        elements.sectionLandingLayout.value = '';
        elements.sectionLandingSidebarFacts.value = '';
        elements.sectionLandingBlocks.value = '';
        elements.sectionCatalogColumns.value = '';
        elements.sectionCatalogRows.value = '';
        renderSectionList();
    };

    const fillSectionForm = (sectionId) => {
        const section = getDatabase().sections?.[sectionId];

        if (!section) {
            return;
        }

        state.editingSectionId = sectionId;
        elements.sectionFormTitle.textContent = `Редактирование: ${section.title}`;
        elements.sectionId.readOnly = true;
        elements.sectionId.value = section.id;
        elements.sectionOrder.value = section.order ?? 9999;
        elements.sectionTitle.value = section.title || '';
        elements.sectionDescription.value = section.description || '';
        elements.sectionStats.value = serializeMeta(section.stats);
        elements.sectionGroups.value = serializeGroups(section.groups);
        elements.sectionLandingLayout.value = section.landingLayout || '';
        elements.sectionLandingSidebarFacts.value = serializeMeta(section.landingSidebarFacts);
        elements.sectionLandingBlocks.value = stringifyJson(section.landingBlocks);
        elements.sectionCatalogColumns.value = stringifyJson(section.catalogColumns);
        elements.sectionCatalogRows.value = stringifyJson(section.catalogRows);
        renderSectionList();
        switchPanel('sections');
    };

    const readArticleForm = () => {
        const articleId = String(elements.articleId.value || '').trim();

        if (!articleId) {
            throw new Error('Укажите ID статьи.');
        }

        const blocks = parseJsonField(elements.articleBlocks.value, 'Blocks JSON');
        const questGuideRaw = String(elements.articleQuestGuide.value || '').trim();
        const questGuide = questGuideRaw ? buildQuestGuideBlock(parseJsonField(questGuideRaw, 'Quest guide JSON')) : null;
        const normalizedBlocks = questGuide ? [questGuide, ...blocks.filter((block) => block?.type !== 'questGuide')] : blocks;

        return {
            id: articleId,
            order: Number(elements.articleOrder.value || 9999),
            title: String(elements.articleTitle.value || '').trim(),
            section: String(elements.articleSection.value || '').trim(),
            group: String(elements.articleGroup.value || '').trim(),
            eyebrow: String(elements.articleEyebrow.value || '').trim(),
            layout: String(elements.articleLayout.value || '').trim(),
            summary: String(elements.articleSummary.value || '').trim(),
            meta: parseMeta(elements.articleMeta.value),
            aliases: parseLines(elements.articleAliases.value),
            intro: parseLines(elements.articleIntro.value),
            checklist: parseLines(elements.articleChecklist.value),
            steps: parseLines(elements.articleSteps.value),
            rewards: parseLines(elements.articleRewards.value),
            tips: parseLines(elements.articleTips.value),
            related: parseRelated(elements.articleRelated.value),
            sidebarFacts: parseMeta(elements.articleSidebarFacts.value),
            blocks: normalizedBlocks,
            source: {
                url: String(elements.articleSourceUrl.value || '').trim(),
                archivedAt: String(elements.articleSourceArchivedAt.value || '').trim(),
                path: String(elements.articleSourcePath.value || '').trim(),
                snapshot: String(elements.articleSourceSnapshot.value || '').trim(),
                sourceType: String(elements.articleSourceType.value || '').trim(),
            },
        };
    };

    const readSectionForm = () => {
        const sectionId = String(elements.sectionId.value || '').trim();
        const groups = parseGroups(elements.sectionGroups.value);

        if (!sectionId) {
            throw new Error('Укажите ID раздела.');
        }

        if (!groups.length) {
            throw new Error('Добавьте хотя бы одну группу раздела.');
        }

        return {
            id: sectionId,
            order: Number(elements.sectionOrder.value || 9999),
            title: String(elements.sectionTitle.value || '').trim(),
            description: String(elements.sectionDescription.value || '').trim(),
            stats: parseMeta(elements.sectionStats.value),
            groups,
            landingLayout: String(elements.sectionLandingLayout.value || '').trim(),
            landingSidebarFacts: parseMeta(elements.sectionLandingSidebarFacts.value),
            landingBlocks: parseJsonField(elements.sectionLandingBlocks.value, 'Landing blocks JSON'),
            catalogColumns: parseJsonField(elements.sectionCatalogColumns.value, 'Catalog columns JSON'),
            catalogRows: parseJsonField(elements.sectionCatalogRows.value, 'Catalog rows JSON'),
        };
    };

    const refreshBackups = async () => {
        try {
            const backupPayload = await api('/api/backups');
            state.backups = backupPayload?.backups || [];
        } catch (error) {
            console.warn('[Admin] Failed to refresh backups:', error);
        }
    };

    const refreshDatabase = async (options = {}) => {
        if (options.database) {
            applyDatabase(options.database);
        } else if (options.forceServerExport) {
            applyDatabase(await api('/api/export'));
        } else if (!Object.keys(getDatabase().articles || {}).length) {
            applyDatabase(await api('/api/export'));
        }

        await refreshBackups();
        renderAll();

        if (options.articleId && state.database.articles[options.articleId]) {
            fillArticleForm(options.articleId);
        }

        if (options.sectionId && state.database.sections[options.sectionId]) {
            fillSectionForm(options.sectionId);
        }
    };

    const handleArticleSave = async (event) => {
        event.preventDefault();

        try {
            const article = readArticleForm();
            const savedArticle = await api(`/api/article/${encodeURIComponent(article.id)}`, {
                method: 'PUT',
                body: JSON.stringify(article),
            });
            const nextDatabase = cloneDatabase();
            nextDatabase.articles[savedArticle.id] = savedArticle;
            await refreshDatabase({ articleId: savedArticle.id, database: nextDatabase });
            showToast(`Статья "${article.title}" сохранена.`);
        } catch (error) {
            showToast(error.message || 'Не удалось сохранить статью.', 'error');
        }
    };

    const handleSectionSave = async (event) => {
        event.preventDefault();

        try {
            const section = readSectionForm();
            await api(`/api/section/${encodeURIComponent(section.id)}`, {
                method: 'PUT',
                body: JSON.stringify(section),
            });
            await refreshDatabase({ sectionId: section.id, forceServerExport: true });
            showToast(`Раздел "${section.title}" сохранен.`);
        } catch (error) {
            showToast(error.message || 'Не удалось сохранить раздел.', 'error');
        }
    };

    const handleSiteSave = async (event) => {
        event.preventDefault();

        try {
            const adsValue = String(elements.siteAds.value || '').trim();
            const savedSite = await api('/api/site', {
                method: 'PUT',
                body: JSON.stringify({
                    name: String(elements.siteName.value || '').trim(),
                    subtitle: String(elements.siteSubtitle.value || '').trim(),
                    ads: adsValue ? parseJsonField(adsValue, 'Ads JSON') : {},
                }),
            });
            const nextDatabase = cloneDatabase();
            nextDatabase.site = savedSite;
            await refreshDatabase({ database: nextDatabase });
            showToast('Настройки сайта сохранены.');
        } catch (error) {
            showToast(error.message || 'Не удалось сохранить настройки сайта.', 'error');
        }
    };

    const handleContactsSave = async (event) => {
        event.preventDefault();

        try {
            const article = readContactsBuilder();
            const savedArticle = await api('/api/article/contacts', {
                method: 'PUT',
                body: JSON.stringify(article),
            });
            const nextDatabase = cloneDatabase();
            nextDatabase.articles[savedArticle.id] = savedArticle;
            await refreshDatabase({ articleId: savedArticle.id, database: nextDatabase });
            showToast('Страница контактов сохранена.');
        } catch (error) {
            showToast(error.message || 'Не удалось сохранить страницу контактов.', 'error');
        }
    };

    const handlePasswordChange = async (event) => {
        event.preventDefault();

        try {
            const currentPassword = String(elements.securityCurrentPassword?.value || '');
            const newPassword = String(elements.securityNewPassword?.value || '');
            const confirmPassword = String(elements.securityConfirmPassword?.value || '');

            if (!currentPassword) {
                throw new Error('Введите текущий пароль.');
            }

            if (!newPassword || newPassword.length < 4) {
                throw new Error('Новый пароль должен содержать минимум 4 символа.');
            }

            if (newPassword !== confirmPassword) {
                throw new Error('Подтверждение пароля не совпадает.');
            }

            const payload = await api('/api/admin/change-password', {
                method: 'POST',
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                    confirmPassword,
                }),
            });

            state.adminUsername = payload?.username || state.adminUsername;

            if (window.L2WikiAdminSession) {
                window.L2WikiAdminSession.username = state.adminUsername;
            }

            if (elements.securityForm) {
                elements.securityForm.reset();
            }

            if (elements.securityUsername) {
                elements.securityUsername.value = state.adminUsername || 'admin';
            }

            showToast(payload?.message || 'Пароль обновлен.');
        } catch (error) {
            showToast(error.message || 'Не удалось обновить пароль.', 'error');
        }
    };

    const handleExport = async () => {
        try {
            const database = await api('/api/export');
            const stamp = new Date().toISOString().replace(/[:.]/g, '-');
            downloadFile(`l2wiki-canonical-${stamp}.json`, JSON.stringify(database, null, 2));
            showToast('Экспорт подготовлен.');
        } catch (error) {
            showToast(error.message || 'Не удалось экспортировать JSON.', 'error');
        }
    };

    const handleImport = async (event) => {
        const [file] = event.target.files || [];

        if (!file) {
            return;
        }

        try {
            const text = await file.text();
            const normalized = store.normalizeDatabase(JSON.parse(text));

            if (!window.confirm(`Импорт заменить текущий canonical snapshot?\n\nРазделов: ${Object.keys(normalized.sections).length}\nСтатей: ${Object.keys(normalized.articles).length}`)) {
                return;
            }

            await api('/api/import', {
                method: 'POST',
                body: JSON.stringify(normalized),
            });
            await refreshDatabase({ forceServerExport: true });
            showToast('Canonical snapshot импортирован.');
        } catch (error) {
            showToast(error.message || 'Не удалось импортировать JSON.', 'error');
        } finally {
            event.target.value = '';
        }
    };

    const handleReset = async () => {
        if (!window.confirm('Перепубликовать текущий canonical snapshot и обновить static-data.js?')) {
            return;
        }

        try {
            await api('/api/reset', {
                method: 'POST',
                body: JSON.stringify({}),
            });
            await refreshDatabase({ forceServerExport: true });
            showToast('Canonical snapshot перепубликован.');
        } catch (error) {
            showToast(error.message || 'Не удалось перепубликовать snapshot.', 'error');
        }
    };

    const handleArticleDelete = async (articleId) => {
        const article = getDatabase().articles?.[articleId];

        if (!article) {
            return;
        }

        if (!window.confirm(`Удалить статью "${article.title}"?`)) {
            return;
        }

        try {
            await api(`/api/article/${encodeURIComponent(articleId)}`, {
                method: 'DELETE',
                body: JSON.stringify({}),
            });

            if (state.editingArticleId === articleId) {
                resetArticleForm();
            }

            const nextDatabase = cloneDatabase();
            delete nextDatabase.articles[articleId];
            await refreshDatabase({ database: nextDatabase });
            showToast(`Статья "${article.title}" удалена.`);
        } catch (error) {
            showToast(error.message || 'Не удалось удалить статью.', 'error');
        }
    };

    const handleSectionDelete = async (sectionId) => {
        const section = getDatabase().sections?.[sectionId];

        if (!section) {
            return;
        }

        if (!window.confirm(`Удалить раздел "${section.title}"? Раздел можно удалить только без статей.`)) {
            return;
        }

        try {
            await api(`/api/section/${encodeURIComponent(sectionId)}`, {
                method: 'DELETE',
                body: JSON.stringify({}),
            });

            if (state.editingSectionId === sectionId) {
                resetSectionForm();
            }

            await refreshDatabase({ forceServerExport: true });
            showToast(`Раздел "${section.title}" удален.`);
        } catch (error) {
            showToast(error.message || 'Не удалось удалить раздел.', 'error');
        }
    };

    elements.panelButtons.forEach((button) => {
        button.addEventListener('click', () => {
            switchPanel(button.dataset.panelButton);
        });
    });

    elements.articleSearchInput.addEventListener('input', (event) => {
        state.articleSearch = event.target.value || '';
        renderArticleList();
    });

    elements.articleSectionFilter.addEventListener('change', (event) => {
        state.articleSectionFilter = event.target.value || '';
        renderArticleList();
    });

    elements.articleSection.addEventListener('change', (event) => {
        populateGroupSelect(event.target.value, '');
    });

    elements.newArticleButton.addEventListener('click', () => {
        resetArticleForm();
        switchPanel('articles');
    });

    elements.articleResetButton.addEventListener('click', () => {
        resetArticleForm();
    });

    elements.newSectionButton.addEventListener('click', () => {
        resetSectionForm();
        switchPanel('sections');
    });

    elements.sectionResetButton.addEventListener('click', () => {
        resetSectionForm();
    });

    elements.articleForm.addEventListener('submit', handleArticleSave);
    elements.sectionForm.addEventListener('submit', handleSectionSave);
    elements.siteForm.addEventListener('submit', handleSiteSave);
    elements.contactsBuilderForm?.addEventListener('submit', handleContactsSave);
    elements.securityForm?.addEventListener('submit', handlePasswordChange);
    elements.exportButton.addEventListener('click', handleExport);
    elements.importInput.addEventListener('change', handleImport);
    elements.resetButton.addEventListener('click', handleReset);
    elements.contactsAddRowButton?.addEventListener('click', () => {
        appendContactsRow();
    });
    elements.contactsRows?.addEventListener('click', (event) => {
        const removeButton = event.target.closest('[data-remove-contact-row]');

        if (!removeButton) {
            return;
        }

        const row = removeButton.closest('[data-contact-row]');
        row?.remove();

        if (!elements.contactsRows.querySelector('[data-contact-row]')) {
            appendContactsRow();
            return;
        }

        renumberContactRows();
    });

    document.addEventListener('click', (event) => {
        const panelButton = event.target.closest('[data-open-panel]');

        if (panelButton) {
            switchPanel(panelButton.dataset.openPanel);
        }

        const editArticleButton = event.target.closest('[data-edit-article]');

        if (editArticleButton) {
            fillArticleForm(editArticleButton.dataset.editArticle);
        }

        const deleteArticleButton = event.target.closest('[data-delete-article]');

        if (deleteArticleButton) {
            handleArticleDelete(deleteArticleButton.dataset.deleteArticle);
        }

        const editSectionButton = event.target.closest('[data-edit-section]');

        if (editSectionButton) {
            fillSectionForm(editSectionButton.dataset.editSection);
        }

        const deleteSectionButton = event.target.closest('[data-delete-section]');

        if (deleteSectionButton) {
            handleSectionDelete(deleteSectionButton.dataset.deleteSection);
        }
    });

    refreshDatabase({ forceServerExport: false })
        .then(() => {
            resetArticleForm();
            resetSectionForm();
            renderAll();
        })
        .catch((error) => {
            console.error('[Admin]', error);
            showToast(error.message || 'Не удалось загрузить canonical snapshot.', 'error');
            renderAll();
        });
})();
