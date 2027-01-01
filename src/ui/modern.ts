/** Lazy presentation capability; the host still owns category and item selection. */
function createModernCatalogShelves(host: any) {
    var cachedRender: any = null,
        cachedOwner: any = null,
        cachedSource: any = null,
        cachedCategory: any,
        cached: any;
    return function (render: any): any {
        var owner = host.__ottClassicScreenPort?.listOwner(),
            catalog = render?.__ottCatalog;
        if (
            !catalog ||
            !owner ||
            owner.model.render !== render ||
            host.getListItemFn !== render
        )
            return;
        var channels = host.__ottChannels,
            channelSource = catalog.channelSource,
            source = channelSource
                ? channels?.remoteCatalog?.()
                : catalog.shelves,
            groups = source?.groups,
            identity = channelSource ? source : source?.source,
            category = catalog.categoryIndex,
            channelRows: any,
            entries: any = Object.create(null);
        if (!Array.isArray(groups)) return;
        function channelRowsCurrent(): boolean {
            return !!(
                channelRows &&
                host.listCatIndex === category &&
                host.listArray === channelRows &&
                host.listDataArray === channelRows &&
                host.cats[host.catsArray[category]] === channelRows &&
                owner.model.items === channelRows &&
                owner.model.rows === channelRows &&
                typeof host.channelsKeyHandler === "function" &&
                owner.model.handler === host.channelsKeyHandler &&
                host.listKeyHandler === host.channelsKeyHandler
            );
        }
        if (channelSource) {
            if (source !== channelSource) {
                if (
                    typeof source.generation !== "number" ||
                    source.generation !== channelSource.generation
                )
                    return;
                category = host.listCatIndex;
            }
            channelRows = host.cats?.[host.catsArray?.[category]];
            if (!source.active() || !channelRowsCurrent()) return;
        }
        if (
            cachedRender === render &&
            cachedOwner === owner &&
            cachedSource === source &&
            cachedCategory === category &&
            cached?.source === identity
        )
            return cached;
        cachedRender = render;
        cachedOwner = owner;
        cachedSource = source;
        cachedCategory = category;
        cached = undefined;
        groups.forEach(function (group: any) {
            if (
                group &&
                typeof group.id === "string" &&
                Array.isArray(group.members)
            )
                entries[group.id] = { group: group, members: group.members };
        });
        function admitted(): boolean {
            return !!(
                owner === host.__ottClassicScreenPort?.listOwner() &&
                owner.foreground() &&
                owner.model.render === render &&
                host.getListItemFn === render &&
                render.__ottCatalog === catalog &&
                !host.__ottKiosk?.enabled?.() &&
                !host.__ottKiosk?.locked?.() &&
                source.groups === groups &&
                (channelSource
                    ? catalog.channelSource === channelSource &&
                      channels === host.__ottChannels &&
                      channels.remoteCatalog() === source &&
                      source.active() &&
                      channelRowsCurrent()
                    : catalog.shelves === source && source.source === identity)
            );
        }
        return (cached = {
            focus: function (groupId: string, index: number): boolean {
                var entry = entries[groupId];
                if (
                    !entry ||
                    groupId === "system:favorites" ||
                    typeof index !== "number" ||
                    !isFinite(index) ||
                    index % 1 ||
                    index < 0 ||
                    index >= entry.members.length
                )
                    return false;
                var members = entry.members,
                    id = members[index];
                if (
                    id == null ||
                    !admitted() ||
                    entry.group.id !== groupId ||
                    entry.group.members !== members ||
                    members[index] !== id
                )
                    return false;
                if (!channelSource)
                    return (
                        typeof source.focus === "function" &&
                        source.focus(groupId, index) === true
                    );
                var category = channels.index(groupId),
                    currentMembers = host.cats[host.catsArray[category]];
                if (
                    category < 0 ||
                    !currentMembers ||
                    currentMembers[index] !== id ||
                    !admitted() ||
                    entry.group.members !== members ||
                    members[index] !== id ||
                    typeof host.channelsList !== "function"
                )
                    return false;
                host.channelsList(category, index);
                return true;
            },
            groups: groups,
            selected: channelSource ? groups[category]?.id : source.selected,
            source: identity,
        });
    };
}

/** Selected-item buttons use the same owned commands as the current list. */
function createModernSelectedActions(host: any) {
    return function () {
        var owner = host.__ottClassicScreenPort?.listOwner(),
            model = owner?.model,
            render = model?.render,
            rows = model?.rows?.length ? model.rows : model?.items,
            index = model?.focus,
            item = rows && rows[index];
        function admitted(): boolean {
            var current = owner?.model;
            return !!(
                owner &&
                owner === host.__ottClassicScreenPort?.listOwner() &&
                owner.foreground() &&
                !host.__ottKiosk?.locked() &&
                !host.__ottKiosk?.enabled?.() &&
                current?.render === render &&
                current?.focus === index &&
                (current?.rows?.length ? current.rows : current?.items) ===
                    rows &&
                rows[index] === item &&
                typeof host._doKey === "function"
            );
        }
        if (
            !(render?.__ottCatalog || render?.__ottMediaRows) ||
            !Array.isArray(rows) ||
            typeof index !== "number" ||
            index < 0 ||
            index >= rows.length ||
            index % 1 ||
            item == null ||
            !admitted()
        )
            return [];
        var media = render.__ottMediaRows
            ? item
            : render.__ottCatalog?.row?.(item)?.__ottMediaItem;
        var actions: any[] = [];
        function add(id: string, label: string, key: number) {
            if (!key) return;
            actions.push({
                id: id,
                label:
                    label === "Play"
                        ? host._("Play")
                        : label === "Open"
                          ? host._("Open")
                          : host._("Description"),
                run: function () {
                    if (
                        admitted() &&
                        (id !== "details" ||
                            host.document
                                ?.getElementById("listPodval")
                                ?.querySelector('[data-ott-key="' + key + '"]'))
                    )
                        host._doKey(key);
                },
            });
        }
        add(
            "play",
            media?.playlist_url || media?.__ottMediaNext ? "Open" : "Play",
            host.keys?.ENTER
        );
        var footer = host.document?.getElementById("listPodval");
        var detailKeys = [host.keys?.INFO, host.keys?.N2];
        for (var i = 0; footer && i < detailKeys.length; i++) {
            var key = Number(detailKeys[i]);
            if (key && footer.querySelector('[data-ott-key="' + key + '"]')) {
                add("details", "Description", key);
                break;
            }
        }
        return actions;
    };
}

/** Variable-length shelves navigate through their current owned presentation. */
function createModernShelfTouch(w: any) {
    function admitted(gesture: any, owner: any, metrics: any): boolean {
        return !!(
            gesture.shelves.source != null &&
            w.__ottModernUi === gesture.shelves.modern &&
            owner === w.__ottClassicScreenPort?.listOwner() &&
            owner?.foreground() &&
            w.isListVisible &&
            metrics?.shelves &&
            metrics.source === gesture.shelves.source &&
            !w.__ottKiosk?.locked?.() &&
            !w.__ottKiosk?.enabled?.() &&
            !w.__ottKiosk?.strict?.()
        );
    }
    return {
        moveTouch: function (
            gesture: any,
            touch: any,
            minX: number,
            isCurrent: () => boolean
        ): boolean {
            if (!gesture.axis) return true;
            var horizontal = gesture.axis === "horizontal";
            var threshold = horizontal ? Math.max(8, minX) : gesture.rowHeight;
            var travel = horizontal
                ? gesture.startX - touch.clientX
                : gesture.referenceY - touch.clientY;
            if (Math.abs(travel) < threshold) return true;
            // Coalesced movement advances one shelf/card. Discard overscroll so
            // reversing at either boundary responds without a long dead zone.
            gesture.startX = touch.clientX;
            gesture.referenceY = touch.clientY;
            var handled = gesture.shelves.modern.navigation?.(
                {
                    id: horizontal
                        ? travel > 0
                            ? "right"
                            : "left"
                        : travel > 0
                          ? "down"
                          : "up",
                },
                gesture.owner
            );
            if (!isCurrent()) return true;
            var owner = w.__ottClassicScreenPort?.listOwner();
            var metrics = w.__ottModernUi?.touchMetrics?.(owner);
            var rows = w.listDataArray?.length ? w.listDataArray : w.listArray;
            if (
                !handled ||
                !admitted(gesture, owner, metrics) ||
                !(metrics.height > 0) ||
                !isFinite(metrics.height) ||
                !rows?.length
            ) {
                gesture.cancelled = gesture.moved = true;
                return true;
            }
            // Only this admitted synchronous transition may replace capture.
            gesture.owner = owner;
            gesture.rows = rows;
            gesture.rowHeight = metrics.height;
            gesture.rowStride = metrics.stride;
            return true;
        },
        touchCurrent: function (gesture: any): boolean {
            return admitted(
                gesture,
                gesture.owner,
                w.__ottModernUi?.touchMetrics?.(gesture.owner)
            );
        },
    };
}

/** Optional presentation adapter. Catalogues, actions and playback stay owned by the host. */
function createModernInterface(w: any) {
    var artworkLoader =
            typeof w.__ottModernArtworkFactory === "function"
                ? w.__ottModernArtworkFactory(w)
                : null,
        defaultSelectedActions = createModernSelectedActions(w),
        catalogShelves = createModernCatalogShelves(w),
        shelfTouch = createModernShelfTouch(w),
        artworkSource: any = null,
        shelfInputTarget: HTMLElement | null = null,
        shelfInputParent: HTMLElement | null = null,
        rows: any[] = [],
        formatter: any = null,
        layout: any = null,
        shapeFormatter: any = null,
        shapeGrid = false,
        shell: HTMLElement | null = null,
        shellParent: HTMLElement | null = null,
        actions: any[] = [],
        actionContext: any = {},
        railFocus = -1,
        shellFormatter: any = null,
        view = "home",
        heroActions: any[] = [],
        heroContext: any = {},
        heroFocus = -1,
        shelfSource: any = null,
        shelfGroups: any[] = [],
        shelfPositions: any = Object.create(null),
        focusedShelfId: any = null,
        hostShelfSelected: any = null,
        providerCatalog: any = null,
        libraryProvider = "",
        providerPreparing = false,
        providerRepaintPending = false,
        providerSignature = "",
        providerRailFocus = -1,
        shelfWheelAt = 0,
        shelfWheelEventAt = 0,
        shelfWheelDelta = 0;
    function supported(): boolean {
        if (w.CSS && typeof w.CSS.supports === "function")
            return w.CSS.supports("display", "grid");
        var probe = w.document.createElement("div");
        probe.style.display = "grid";
        return probe.style.display === "grid";
    }
    function enabled(): boolean {
        return (
            Number(w.settings ? w.settings.interfaceMode : w.sInterfaceMode) ===
                1 &&
            (!w.__ottInterfaceModeState ||
                w.__ottInterfaceModeState.effective === 1)
        );
    }
    function escape(value: any): string {
        return String(value == null ? "" : value).replace(
            /[&<>"']/g,
            function (character) {
                return {
                    "'": "&#39;",
                    '"': "&quot;",
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                }[character]!;
            }
        );
    }
    function text(value: any): string {
        return String(value == null ? "" : value)
            .replace(/\s+/g, " ")
            .trim();
    }
    function artwork(value: any): string {
        var url = String(value || "").trim();
        if (/[\u0000-\u001f\u007f]/.test(url)) return "";
        if (
            /^[a-z][a-z0-9+.-]*:/i.test(url) &&
            !/^(https?:|blob:|data:image\/(?:png|jpe?g|webp|gif|avif|svg\+xml);)/i.test(
                url
            )
        )
            return "";
        return url;
    }
    function project(item: any): any {
        var catalog = formatter && formatter.__ottCatalog;
        var channel = catalog ? catalog.row(item) : null;
        var media = channel
            ? channel.__ottMediaItem
            : formatter && formatter.__ottMediaRows
              ? item
              : null;
        if (!channel && !media) return null;
        var mixed = catalog && catalog.kind === "mixed";
        var summary = media
            ? media.description || media.summary || media.plot || ""
            : channel.description || channel.descr || "";
        var synopsisOffset = media?.__ottMediaSynopsisOffset;
        // The source identifies its synopsis within the full description. Keep
        // its title/year/duration in Details without duplicating long plot text.
        if (
            typeof summary === "string" &&
            typeof synopsisOffset === "number" &&
            isFinite(synopsisOffset) &&
            synopsisOffset % 1 === 0 &&
            synopsisOffset >= -1 &&
            synopsisOffset <= summary.length
        )
            summary =
                synopsisOffset === -1 ? "" : summary.slice(synopsisOffset);
        var channelProgress: number | null = null;
        if (
            !media &&
            channel &&
            typeof channel.time === "number" &&
            typeof channel.time_to === "number" &&
            isFinite(channel.time) &&
            isFinite(channel.time_to) &&
            channel.time_to > channel.time
        )
            channelProgress = Math.max(
                0,
                Math.min(
                    100,
                    ((Date.now() / 1000 - channel.time) /
                        (channel.time_to - channel.time)) *
                        100
                )
            );
        return {
            backdrop: artwork(
                (media &&
                    (media.backdrop ||
                        media.poster ||
                        media.art ||
                        media.thumb)) ||
                    (channel && (channel.backdrop || channel.art))
            ),
            channel: channel,
            id: item,
            image: artwork(
                (media && (media.poster || media.logo_30x30)) ||
                    (catalog && catalog.picon
                        ? catalog.picon(item)
                        : channel && (channel.logo || channel.icon))
            ),
            media: !!media || !!mixed,
            meta: text(
                mixed
                    ? channel.modernMeta || ""
                    : media
                      ? media.__ottMediaCollection || media.year || ""
                      : channel.modernMeta || channel.name || ""
            ),
            playing: !!(catalog && catalog.playing && catalog.playing(item)),
            progress: channelProgress,
            summary: summary,
            title: text(
                channel
                    ? channel.modernTitle || channel.channel_name
                    : media.title || media.name
            ),
        };
    }
    function projectProvider(ref: any, row: any): any {
        var media = ref.kind === "media";
        var providerLabel = text(row.providerLabel || row.providerId);
        return {
            backdrop: "",
            channel: null,
            eyebrow: providerLabel,
            id: ref.itemId,
            image: artwork(ref.logo),
            media: media,
            meta: providerLabel,
            playing: false,
            progress: null,
            summary: "",
            title: text(ref.title || ref.itemId),
        };
    }
    function label(value: string): string {
        if (typeof w._ !== "function") return value;
        if (value === "Menu") return w._("Menu");
        if (value === "Channel list") return w._("Channel list");
        if (value === "Media Library") return w._("Media Library");
        if (value === "Channels") return w._("Channels");
        if (value === "Favorites") return w._("Favorites");
        if (value === "Home") return w._("Home");
        return value;
    }
    function homeView(): boolean {
        return shapeGrid && view === "home";
    }
    function catalogFormatter(): boolean {
        return !!(
            formatter &&
            (formatter.__ottCatalog || formatter.__ottMediaRows)
        );
    }
    function libraryView(): boolean {
        return shapeGrid && !homeView() && catalogFormatter();
    }
    function libraryScoped(): boolean {
        return !!(libraryView() && libraryProvider && providerRailAvailable());
    }
    function allLabel(): string {
        return typeof w._ === "function" ? w._("All") : "All";
    }
    function allCategoriesLabel(): string {
        return typeof w._ === "function"
            ? w._("All categories")
            : "All categories";
    }
    function railFolders(): any[] {
        var folders =
            providerCatalog && typeof providerCatalog.active === "function"
                ? providerCatalog.active()
                : [];
        if (!libraryView()) return folders;
        return [{ id: "", label: allLabel() }].concat(folders);
    }
    function icon(id: string): string {
        var paths: any = {
            browse: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
            categories: '<path d="M4 6h16M4 12h16M4 18h16"/>',
            details:
                '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v1"/>',
            favorites:
                '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
            home: '<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
            library:
                '<rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>',
            play: '<path d="m8 4 12 8-12 8z"/>',
            providers:
                '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m9 9 6 3-6 3z"/>',
            search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
            settings:
                '<circle cx="12" cy="12" r="3"/><path d="m9 3 6 0 1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z"/>',
        };
        return paths[id]
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                  paths[id] +
                  "</svg>"
            : "";
    }
    function changeView(next: string): void {
        if (next === view) return;
        view = next;
        if (next !== "library") libraryProvider = "";
        railFocus = heroFocus = -1;
        refresh();
    }
    function foreground(): any {
        var owner = w.__ottClassicScreenPort?.listOwner?.();
        return owner && owner.foreground() && w.isListVisible ? owner : null;
    }
    function locked(): boolean {
        return !!(w.__ottKiosk?.locked?.() || w.__ottKiosk?.enabled?.());
    }
    function removeShell(): void {
        bindShelfInput(null);
        artworkLoader?.reset();
        providerPreparing = false;
        providerRepaintPending = false;
        providerCatalog?.cancelPending?.();
        libraryProvider = "";
        railFocus = -1;
        heroFocus = -1;
        providerRailFocus = -1;
        actions = [];
        heroActions = [];
        actionContext = {};
        heroContext = {};
        if (shell && shell.parentNode) shell.parentNode.removeChild(shell);
        if (shellParent)
            shellParent.classList.remove(
                "modern-screen",
                "modern-screen-catalog",
                "modern-screen-grid",
                "modern-screen-live",
                "modern-screen-menu",
                "modern-empty",
                "modern-rail-focused",
                "modern-has-controls",
                "modern-has-shelves",
                "modern-view-home",
                "modern-view-library",
                "modern-provider-focused"
            );
        shell = shellParent = null;
        shellFormatter = null;
    }
    function syncRailFocus(): void {
        if (!shell) return;
        var buttons = shell.querySelectorAll(".modern-rail-action");
        for (var i = 0; i < buttons.length; i++) {
            var button = buttons[i] as HTMLElement;
            button.classList.toggle("modern-rail-selected", i === railFocus);
            button.tabIndex = i === Math.max(0, railFocus) ? 0 : -1;
            if (i === railFocus) button.focus();
        }
    }
    function focusRail(index: number): void {
        if (!shell || !actions.length || locked()) return;
        var direction = index < railFocus ? -1 : 1;
        var target = Math.max(0, Math.min(actions.length - 1, index));
        while (actions[target].disabled) {
            target += direction;
            if (target < 0 || target >= actions.length) return;
        }
        railFocus = target;
        heroFocus = -1;
        shellParent?.classList.add("modern-rail-focused");
        syncRailFocus();
    }
    function focusContent(): void {
        railFocus = -1;
        heroFocus = -1;
        shellParent?.classList.remove("modern-rail-focused");
        syncRailFocus();
        var focused = shelfGroups[shelfIndex()];
        if (layout?.shelves && focused && focused.kind === "provider") {
            var position = shelfPosition(focused, true);
            var providerCard =
                w.document.getElementById("modernProviderItem" + position) ||
                w.document.getElementById(
                    "modernProviderShelf" + shelfIndex() + "Item" + position
                );
            if (providerCard) providerCard.focus();
            return;
        }
        var selected = w.document.getElementById("it" + w.selIndex);
        if (selected) selected.focus();
    }
    function invokeAction(index: number, event?: Event): void {
        var owner = foreground();
        var action = actions[index];
        if (!enabled() || !owner || !action || action.disabled || locked())
            return;
        // Buttons retained by a settings/confirmation overlay are never active.
        if (owner.model.render !== formatter) return;
        railFocus = -1;
        shellParent?.classList.remove("modern-rail-focused");
        if (action.key && typeof w._doKey === "function")
            w._doKey(action.key, event);
        else if (typeof action.run === "function") action.run();
    }
    function providerRailAvailable(): boolean {
        var catalog = providerCatalog;
        // A single provider needs no switcher; keeping the rail out of the
        // focus path preserves the existing first-row Up navigation.
        return !!(catalog && catalog.active().length > 1);
    }
    function activeProviderIndex(): number {
        if (!providerRailAvailable()) return -1;
        var folders = providerCatalog.active(),
            activeId = w.__ottActiveProviderDriver?.id || "";
        for (var i = 0; i < folders.length; i++) {
            if (folders[i].id === activeId) return i;
        }
        return 0;
    }
    function railIndex(): number {
        if (!libraryView()) return activeProviderIndex();
        var folders = providerCatalog ? providerCatalog.active() : [];
        for (var i = 0; i < folders.length; i++) {
            if (folders[i].id === libraryProvider) return i + 1;
        }
        return 0;
    }
    function providerShelvesSignature(): string {
        var catalog = providerCatalog;
        if (!catalog || typeof catalog.shelves !== "function") return "";
        var list: any;
        try {
            list = catalog.shelves();
        } catch (_) {
            return "";
        }
        if (!Array.isArray(list)) return "";
        var parts: string[] = [];
        for (var i = 0; i < list.length && parts.length < 64; i++) {
            var shelf = list[i];
            if (
                !shelf ||
                typeof shelf.id !== "string" ||
                !Array.isArray(shelf.items)
            )
                continue;
            parts.push(
                String(shelf.providerId || "") +
                    "/" +
                    shelf.id +
                    "/" +
                    shelf.items.length
            );
        }
        return parts.join("|");
    }
    function providerCatalogChanged(): void {
        if (!shell || !enabled() || !w.isListVisible) return;
        var next = providerShelvesSignature();
        if (next === providerSignature) return;
        if (providerPreparing) {
            providerRepaintPending = true;
            return;
        }
        providerSignature = next;
        if (typeof w.showPage === "function") w.showPage(true);
    }
    function ensureProviderCatalog(): any {
        if (
            !providerCatalog &&
            typeof w.__ottModernProviders?.create === "function"
        ) {
            providerCatalog = w.__ottModernProviders.create(w, {
                onChange: function () {
                    if (shell && enabled()) syncProviderRail();
                    providerCatalogChanged();
                },
                play: function (item: any) {
                    return typeof w.__ottModernPlayItem === "function"
                        ? w.__ottModernPlayItem(item) === true
                        : false;
                },
            });
        }
        return providerCatalog;
    }
    function providerStateText(state: string, count: number): string {
        var labelFn =
            w.__ottModernProviders && w.__ottModernProviders.stateLabel;
        if (typeof labelFn === "function") return labelFn(state, count);
        return state;
    }
    function syncProviderRail(): void {
        if (!shell) return;
        var nav = shell.querySelector(
            "#modernProviderRail"
        ) as HTMLElement | null;
        if (!nav) return;
        var catalog = providerCatalog;
        var showingCatalog = !!(
            formatter &&
            (formatter.__ottCatalog || formatter.__ottMediaRows)
        );
        if (!catalog || locked() || !showingCatalog) {
            nav.hidden = true;
            nav.textContent = "";
            providerRailFocus = -1;
            shellParent?.classList.remove("modern-provider-focused");
            return;
        }
        var folders = catalog.active();
        if (folders.length <= 1) {
            nav.hidden = true;
            nav.textContent = "";
            providerRailFocus = -1;
            shellParent?.classList.remove("modern-provider-focused");
            return;
        }
        if (
            libraryProvider &&
            !folders.some(function (folder: any) {
                return folder.id === libraryProvider;
            })
        )
            libraryProvider = "";
        nav.hidden = false;
        nav.setAttribute(
            "aria-label",
            typeof w._ === "function" ? w._("Folders") : "Folders"
        );
        var entries = railFolders(),
            library = libraryView(),
            activeId = w.__ottActiveProviderDriver?.id || "";
        if (providerRailFocus >= entries.length)
            providerRailFocus = entries.length - 1;
        nav.textContent = "";
        entries.forEach(function (folder: any, index: number) {
            var isAll = library && folder.id === "",
                status = isAll
                    ? { itemCount: 0, state: "ready" }
                    : catalog.status(folder.id),
                selected = library
                    ? folder.id === libraryProvider
                    : folder.id === activeId;
            var button = w.document.createElement(
                "button"
            ) as HTMLButtonElement;
            button.type = "button";
            button.className = "modern-provider-folder";
            button.setAttribute("data-modern-provider", folder.id);
            button.setAttribute("data-provider-state", status.state);
            button.setAttribute("role", "tab");
            button.setAttribute("aria-selected", String(selected));
            button.setAttribute("aria-label", folder.label);
            button.tabIndex = providerRailFocus === index ? 0 : -1;
            if (providerRailFocus === index)
                button.classList.add("modern-provider-selected");
            var glyph = w.document.createElement("span");
            glyph.className = "modern-provider-icon";
            glyph.setAttribute("aria-hidden", "true");
            glyph.innerHTML = icon("providers");
            var copy = w.document.createElement("span");
            copy.className = "modern-provider-copy";
            var name = w.document.createElement("span");
            name.className = "modern-provider-name";
            name.textContent = folder.label;
            var state = w.document.createElement("span");
            state.className = "modern-provider-state";
            state.textContent = isAll
                ? allCategoriesLabel()
                : providerStateText(status.state, status.itemCount);
            copy.appendChild(name);
            copy.appendChild(state);
            button.appendChild(glyph);
            button.appendChild(copy);
            button.onclick = function (event: Event) {
                event.preventDefault();
                event.stopPropagation();
                focusProviderRail(index);
                openProviderFolder(index);
            };
            nav!.appendChild(button);
        });
        if (providerRailFocus >= 0) {
            var focused = nav.querySelectorAll(".modern-provider-folder")[
                providerRailFocus
            ] as HTMLElement | undefined;
            if (focused && w.document.activeElement !== focused)
                focused.focus();
        }
    }
    function focusProviderRail(index: number): void {
        if (!shell || !providerRailAvailable() || locked()) return;
        var folders = railFolders();
        providerRailFocus = Math.max(0, Math.min(folders.length - 1, index));
        railFocus = -1;
        heroFocus = -1;
        shellParent?.classList.add("modern-provider-focused");
        shellParent?.classList.remove("modern-rail-focused");
        syncProviderRail();
        var buttons = shell.querySelectorAll(".modern-provider-folder");
        if (buttons[providerRailFocus])
            (buttons[providerRailFocus] as HTMLElement).focus();
    }
    function openProviderFolder(index: number): void {
        if (!providerRailAvailable()) return;
        var folder = railFolders()[index];
        if (!folder) return;
        providerRailFocus = -1;
        shellParent?.classList.remove("modern-provider-focused");
        if (libraryView()) {
            // Library folders filter the shown provider categories instead of
            // switching the host's active provider or reloading its source.
            if (libraryProvider === folder.id) {
                syncProviderRail();
                focusContent();
                return;
            }
            libraryProvider = folder.id;
            if (folder.id) providerCatalog.loadProvider(folder.id);
            syncProviderRail();
            if (typeof w.showPage === "function") w.showPage(true);
            focusContent();
            return;
        }
        providerCatalog.loadProvider(folder.id);
        if (typeof w.__ottModernOpenProvider === "function") {
            w.__ottModernOpenProvider(folder.id, folder);
        } else if (
            typeof w.selectProviderByIndex === "function" &&
            Array.isArray(w.providerIds)
        ) {
            var position = w.providerIds.indexOf(folder.id);
            if (position >= 0) w.selectProviderByIndex(position);
        }
        syncProviderRail();
        focusContent();
    }
    function makeShell(): boolean {
        var parent = w.document.getElementById("list");
        if (!enabled() || !parent) {
            removeShell();
            return false;
        }
        if (shell && shellParent !== parent) removeShell();
        shellParent = parent;
        if (!shell) {
            shell = w.document.createElement("div") as HTMLElement;
            shell.id = "modernShell";
            shell.innerHTML =
                '<nav id="modernRail"><div class="modern-rail-actions"></div></nav>' +
                '<nav class="modern-account-actions"></nav>' +
                '<section id="modernHero"><div class="modern-hero-art"></div><div class="modern-hero-copy"><span class="modern-eyebrow"></span><h1 class="modern-hero-title"></h1><div class="modern-hero-meta"></div><div class="modern-hero-progress" hidden><span></span></div><div class="modern-hero-summary"></div><div class="modern-hero-actions"></div></div></section>' +
                '<header id="modernLibraryHeading"><span class="modern-library-title"></span><div class="modern-library-actions"></div><span class="modern-library-count"></span></header>' +
                '<nav id="modernProviderRail" class="modern-provider-rail" role="tablist" hidden></nav>';
            shell
                .querySelector("#modernRail")!
                .setAttribute("aria-label", label("Menu"));
            parent.insertBefore(shell, parent.firstChild);
        }
        parent.classList.add("modern-screen");
        return true;
    }
    function actionButton(
        action: any,
        retained: any,
        hero: boolean
    ): HTMLButtonElement {
        var button = retained || w.document.createElement("button");
        if (!retained) {
            button.type = "button";
            button.className = "modern-" + (hero ? "hero" : "rail") + "-action";
            button.setAttribute(
                "data-modern-" + (hero ? "hero-" : "") + "action",
                action.id
            );
            button.innerHTML =
                (hero
                    ? ""
                    : '<span class="modern-rail-icon" aria-hidden="true">') +
                icon(action.id) +
                (hero ? "" : "</span>") +
                (hero
                    ? "<span></span>"
                    : '<span class="modern-rail-label"></span>');
        }
        button.setAttribute("aria-label", action.label);
        if (!hero) {
            button.title = action.label;
            if (action.active) button.setAttribute("aria-current", "page");
            else button.removeAttribute("aria-current");
            button.disabled = !!action.disabled || locked();
            var image = button.firstElementChild;
            if (!icon(action.id) && image.textContent !== (action.icon || "•"))
                image.textContent = action.icon || "•";
        }
        var caption = button.lastElementChild;
        if (caption.textContent !== action.label)
            caption.textContent = action.label;
        return button;
    }
    function bindAction(
        button: HTMLButtonElement,
        action: any,
        index: number,
        owner: any,
        hero?: boolean,
        item?: any
    ): void {
        function activate(event: Event): void {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
            if (
                (hero ? heroActions : actions)[index] !== action ||
                foreground() !== owner ||
                !shell?.contains(button)
            )
                return;
            if (!hero) invokeAction(index, event);
            else if (
                enabled() &&
                !locked() &&
                owner &&
                owner.model.render === formatter &&
                heroItemCurrent(item)
            ) {
                heroFocus = -1;
                if (typeof action.run === "function") action.run();
                else if (action.key && typeof w._doKey === "function")
                    w._doKey(action.key, event);
            }
        }
        button.onclick = activate;
        button.onkeydown = function (event) {
            if (event.key === "Enter" || event.key === " ") activate(event);
        };
        button.onfocus = function () {
            if (hero) {
                railFocus = -1;
                heroFocus = index;
                shellParent?.classList.remove("modern-rail-focused");
                syncRailFocus();
            } else if (actions[index] === action && railFocus !== index)
                focusRail(index);
        };
    }
    function region(action: any): number {
        return action.id === "categories"
            ? 2
            : action.id === "providers" || action.id === "settings"
              ? 1
              : 0;
    }
    function renderActionButtons(
        next: any[],
        context: any,
        owner: any,
        roots: any[],
        hero = false,
        item?: any
    ): void {
        var previous = hero ? heroActions : actions;
        var retained = shell!.querySelectorAll(
            hero ? ".modern-hero-action" : ".modern-rail-action"
        );
        var reuse =
            context.owner === owner &&
            context.renderer === formatter &&
            context.item === item &&
            previous.length === next.length &&
            retained.length === next.length &&
            next.every(function (action, index) {
                return previous[index].id === action.id;
            });
        context.owner = owner;
        context.renderer = formatter;
        context.item = item;
        if (hero) heroActions = next;
        else actions = next;
        if (!reuse)
            roots.forEach(function (root) {
                root.textContent = "";
            });
        if (hero) roots[0].hidden = !next.length;
        next.forEach(function (action, index) {
            var button = actionButton(action, reuse && retained[index], hero);
            if (!hero) button.tabIndex = index === 0 ? 0 : -1;
            bindAction(button, action, index, owner, hero, item);
            if (!reuse) roots[hero ? 0 : region(action)].appendChild(button);
        });
    }
    function syncActions(): void {
        if (!shell) return;
        var supplied =
            typeof w.__ottModernActions === "function"
                ? w.__ottModernActions()
                : [];
        var next: any[] = [];
        var used: any = Object.create(null);
        function add(action: any): void {
            if (!action || !action.id || !action.label || used[action.id])
                return;
            var name = "label:" + text(action.label).toLowerCase();
            if (used[name]) return;
            used[action.id] = used[name] = true;
            next.push(action);
        }
        if (!Array.isArray(supplied)) supplied = [];
        var browse = supplied.filter(function (action) {
            return action?.id === "browse";
        })[0];
        var library = supplied.filter(function (action) {
            return action?.id === "library";
        })[0];
        var catalog = !!(
            formatter &&
            (formatter.__ottCatalog || formatter.__ottMediaRows)
        );
        if (catalog) {
            if (shapeGrid)
                add({
                    active: homeView(),
                    id: "home",
                    label: label("Home"),
                    run: function () {
                        changeView("home");
                    },
                });
            add({
                active: !homeView(),
                id: "library",
                label: shapeGrid ? label("Media Library") : label("Channels"),
                run: function () {
                    changeView("library");
                },
            });
            used.browse = true;
        } else
            add(
                browse ||
                    library || {
                        icon: "▦",
                        id: "browse",
                        label: label("Channel list"),
                        run: focusContent,
                    }
            );
        supplied.slice(0, 10).forEach(function (action) {
            // The contextual heading is absent on option pages; it must not
            // leave an invisible but keyboard-active category control behind.
            if (!catalog && action?.id === "categories") return;
            add(action);
        });
        var footer = w.document.getElementById("listPodval");
        var buttons = footer && footer.querySelectorAll("[data-ott-key]");
        if (typeof w.__ottModernActions !== "function" && buttons)
            for (var i = 0; i < Math.min(buttons.length, 8); i++) {
                var key = Number(buttons[i].getAttribute("data-ott-key"));
                var title =
                    buttons[i].getAttribute("aria-label") ||
                    buttons[i].getAttribute("title") ||
                    text(buttons[i].textContent);
                if (key && title)
                    add({
                        icon: "•",
                        id: "key-" + key,
                        key: key,
                        label: title,
                    });
            }
        // The focus order follows the rendered groups, including controls moved
        // out of the capsule. Stable action IDs keep host routes authoritative.
        var groups: any[][] = [[], [], []];
        next.forEach(function (action) {
            groups[region(action)].push(action);
        });
        next = groups[0].concat(groups[1], groups[2]);
        var focusedId =
            railFocus >= 0 && actions[railFocus] && actions[railFocus].id;
        var roots = [
            shell.querySelector(".modern-rail-actions")!,
            shell.querySelector(".modern-account-actions")!,
            shell.querySelector(".modern-library-actions")!,
        ];
        var controlOwner = foreground();
        // IDs determine the region; unchanged screens retain pointer targets.
        renderActionButtons(next, actionContext, controlOwner, roots);
        if (focusedId)
            railFocus = actions
                .map(function (action) {
                    return action.id;
                })
                .indexOf(focusedId);
        if (railFocus >= 0 && actions.length) focusRail(railFocus);
        else syncRailFocus();
    }
    function syncControls(): void {
        if (!shellParent) return;
        var controls = w.document.querySelector(
            "#listDetail #mediaPlaybackControls"
        );
        shellParent.classList.toggle(
            "modern-has-controls",
            !!(
                controls &&
                !controls.hidden &&
                controls.style.display !== "none" &&
                controls.querySelector("[data-ott-key]")
            )
        );
    }
    function syncScreen(): void {
        if (!makeShell()) return;
        var isCatalog = !!(
            formatter &&
            (formatter.__ottCatalog || formatter.__ottMediaRows)
        );
        shellParent!.classList.toggle("modern-screen-catalog", isCatalog);
        shellParent!.classList.toggle("modern-screen-menu", !isCatalog);
        shellParent!.classList.toggle(
            "modern-view-home",
            isCatalog && homeView()
        );
        shellParent!.classList.toggle(
            "modern-view-library",
            isCatalog && !homeView()
        );
        shellParent!.classList.toggle(
            "modern-screen-grid",
            isCatalog && shapeGrid
        );
        shellParent!.classList.toggle(
            "modern-screen-live",
            isCatalog && !shapeGrid
        );
        if (shellFormatter !== formatter) {
            railFocus = -1;
            shellParent!.classList.remove("modern-rail-focused");
            shellFormatter = formatter;
        }
        syncActions();
        syncProviderRail();
        syncControls();
        var title = w.document.getElementById("listCaption");
        var heading = shell!.querySelector(".modern-library-title")!;
        var caption = title && title.cloneNode(true);
        if (caption) {
            var clock = caption.querySelector("#listTime");
            if (clock) clock.remove();
        }
        var captionText = caption
            ? text(caption.textContent)
            : label("Channel list");
        var prefix = text(
            typeof w._ === "function"
                ? w._("Channel list. Category: ")
                : "Channel list. Category: "
        );
        heading.textContent =
            captionText.indexOf(prefix) === 0
                ? text(captionText.slice(prefix.length))
                : captionText;
        var count = shell!.querySelector(".modern-library-count")!;
        count.textContent = shelfCountText();
        updateHero();
    }
    function shelfCountText(): string {
        var provider = focusedProviderShelf();
        if (provider)
            return provider.position + 1 + " / " + provider.row.members.length;
        return rows.length
            ? Math.min(rows.length, Math.max(0, Number(w.selIndex) || 0) + 1) +
                  " / " +
                  rows.length
            : "";
    }
    function updateHero(): void {
        if (!shell) return;
        var catalog = !!(
            formatter &&
            (formatter.__ottCatalog || formatter.__ottMediaRows)
        );
        var providerFocus = focusedProviderShelf();
        var row = providerFocus
            ? projectProvider(providerFocus.item, providerFocus.row)
            : catalog &&
                enabled() &&
                w.selIndex >= 0 &&
                w.selIndex < rows.length
              ? project(rows[w.selIndex])
              : null;
        shellParent!.classList.toggle("modern-empty", catalog && !row);
        var hero = shell.querySelector("#modernHero") as HTMLElement;
        hero.hidden = !row;
        updateHeroActions(row);
        if (!row) return;
        shell.querySelector(".modern-library-count")!.textContent =
            shelfCountText();
        shell.querySelector(".modern-eyebrow")!.textContent =
            row.eyebrow ||
            (formatter.__ottCatalog?.kind === "mixed"
                ? label("Favorites")
                : row.media
                  ? label("Media Library")
                  : label("Channels"));
        shell.querySelector(".modern-hero-title")!.textContent = row.title;
        shell.querySelector(".modern-hero-meta")!.textContent = row.meta;
        var heroProgress = shell.querySelector(
            ".modern-hero-progress"
        ) as HTMLElement | null;
        if (heroProgress) {
            var liveProgress = !row.media && row.progress != null;
            heroProgress.hidden = !liveProgress;
            var heroFill = heroProgress.querySelector("span");
            if (heroFill)
                heroFill.style.width = liveProgress ? row.progress + "%" : "0%";
        }
        hero.classList.toggle("modern-hero-channel", !row.media);
        var summary = shell.querySelector(".modern-hero-summary")!;
        // Use the shared, allowlisted description renderer. Provider formatting
        // is metadata, not literal title text or arbitrary executable HTML.
        if (typeof w.getMediaDescr === "function") {
            var description = w.getMediaDescr({ description: row.summary });
            if (summary.innerHTML !== description)
                summary.innerHTML = description;
        } else if (summary.textContent !== String(row.summary)) {
            summary.textContent = String(row.summary);
        }
        var art = shell.querySelector(".modern-hero-art")!;
        var existing = art.querySelector("img");
        var heroImage = row.backdrop || row.image;
        if (
            (existing && existing.getAttribute("data-modern-artwork")) !==
            (heroImage || null)
        ) {
            art.textContent = "";
            if (heroImage) {
                var image = w.document.createElement("img");
                image.alt = "";
                image.decoding = "async";
                image.setAttribute("data-modern-artwork", heroImage);
                art.appendChild(image);
            }
        }
        decorateArtwork(art as HTMLElement);
        hero.classList.toggle("modern-hero-with-art", !!heroImage);
    }
    function focusHero(index: number): void {
        if (!shell || !heroActions.length || locked()) return;
        var buttons = shell.querySelectorAll(".modern-hero-action");
        index = Math.max(0, Math.min(buttons.length - 1, index));
        railFocus = -1;
        heroFocus = index;
        shellParent?.classList.remove("modern-rail-focused");
        (buttons[index] as HTMLElement).focus();
    }
    function updateHeroActions(row: any): void {
        if (!shell) return;
        var root = shell.querySelector(".modern-hero-actions") as HTMLElement;
        var owner = foreground();
        var providerFocus = focusedProviderShelf();
        var item: any, next: any[];
        if (providerFocus) {
            item = providerFocus.item;
            next =
                row && owner
                    ? [
                          {
                              id: "play",
                              label:
                                  typeof w._ === "function"
                                      ? w._("Play")
                                      : "Play",
                              run: function () {
                                  var current = focusedProviderShelf();
                                  if (
                                      current &&
                                      current.item === item &&
                                      current.row === providerFocus.row &&
                                      shelfCurrent(foreground())
                                  )
                                      activateProviderItem(
                                          current.row,
                                          current.position
                                      );
                              },
                          },
                      ]
                    : [];
        } else {
            item = rows[Number(w.selIndex)];
            var supplied =
                row && (homeView() || !shapeGrid) && owner
                    ? typeof w.__ottModernSelectedActions === "function"
                        ? w.__ottModernSelectedActions()
                        : defaultSelectedActions()
                    : [];
            next = Array.isArray(supplied)
                ? supplied.filter(function (action) {
                      return (
                          action &&
                          (action.id === "play" || action.id === "details") &&
                          action.label &&
                          !action.disabled
                      );
                  })
                : [];
        }
        renderActionButtons(next, heroContext, owner, [root], true, item);
        if (heroFocus >= 0 && heroActions.length) focusHero(heroFocus);
        else heroFocus = -1;
    }
    function clearDetail(): void {
        var detail = w.document.getElementById("listDetail");
        if (detail) {
            detail.classList.remove("modern-detail");
            var decorated = detail.querySelectorAll(
                ".modern-detail-title, .modern-description, .modern-detail-art"
            );
            for (var index = 0; index < decorated.length; index++)
                decorated[index].classList.remove(
                    "modern-detail-title",
                    "modern-description",
                    "modern-detail-art"
                );
        }
    }
    function reset(container: HTMLElement | null): void {
        layout = null;
        shellParent?.classList.remove("modern-empty");
        clearDetail();
        if (!container) return;
        container.classList.remove(
            "modern-catalog",
            "modern-grid",
            "modern-live",
            "modern-options",
            "modern-shelves",
            "modern-shelf-compact"
        );
        container.style.display = "";
        container.style.gridTemplateColumns = "";
        container.style.gridAutoRows = "";
        container.style.gap = "";
    }
    function shelves(): any {
        if (homeView()) return catalogShelves(formatter);
        if (libraryScoped())
            return {
                groups: [],
                selected: null,
                source: "library-provider:" + libraryProvider,
            };
        return null;
    }
    function catalogShelfRows(capability: any): any[] {
        // Membership arrays belong to the source. Only category descriptors are
        // projected here; a repaint never walks/copies every media item.
        return capability.groups
            .filter(function (group: any) {
                return (
                    group &&
                    typeof group.id === "string" &&
                    group.id !== "system:favorites" &&
                    Array.isArray(group.members) &&
                    group.members.length > 0
                );
            })
            .map(function (group: any) {
                return {
                    domId: group.id,
                    group: group,
                    groupId: group.id,
                    id: group.id,
                    kind: "catalog",
                    members: group.members,
                    name: group.name,
                };
            });
    }
    function providerShelfRows(
        catalogRows: any[],
        providerFilter?: string
    ): any[] {
        var catalog = providerCatalog;
        if (!catalog || typeof catalog.shelves !== "function") return [];
        var list: any;
        try {
            list = catalog.shelves();
        } catch (_) {
            return [];
        }
        if (!Array.isArray(list)) return [];

        var activeId = w.__ottActiveProviderDriver?.id || "",
            seen: any = Object.create(null),
            rows: any[] = [];
        for (var i = 0; i < list.length && rows.length < 64; i++) {
            var shelf = list[i];
            if (
                !shelf ||
                typeof shelf.id !== "string" ||
                !shelf.id ||
                typeof shelf.providerId !== "string" ||
                !shelf.providerId ||
                !Array.isArray(shelf.items) ||
                !shelf.items.length
            )
                continue;
            if (providerFilter) {
                if (shelf.providerId !== providerFilter) continue;
            } else if (
                catalogRows.length &&
                activeId &&
                shelf.providerId === activeId
            )
                // The active provider's own catalogue is already shown as host rows.
                continue;
            var id = "provider:" + shelf.id;
            if (seen[id]) continue;
            seen[id] = true;
            var refs: any[] = [];
            for (
                var position = 0;
                position < shelf.items.length && refs.length < 500;
                position++
            ) {
                var ref = shelf.items[position];
                if (
                    ref &&
                    typeof ref === "object" &&
                    typeof ref.itemId === "string" &&
                    ref.itemId &&
                    typeof ref.providerId === "string" &&
                    ref.providerId
                )
                    refs.push(ref);
            }
            if (!refs.length) continue;
            var providerLabel = text(shelf.providerLabel || shelf.providerId),
                category = text(shelf.label || shelf.categoryId || "");
            rows.push({
                categoryId: shelf.categoryId,
                domId: shelf.id,
                id: id,
                kind: "provider",
                members: refs,
                name: providerLabel + (category ? " · " + category : ""),
                providerId: shelf.providerId,
                providerLabel: providerLabel,
                shelf: shelf,
            });
        }
        return rows;
    }
    function prepareShelves(): boolean {
        var capability = shelves(),
            scoped = libraryScoped();
        if (!capability || (!scoped && !Array.isArray(capability.groups))) {
            shelfGroups = [];
            focusedShelfId = null;
            return false;
        }
        if (!Array.isArray(capability.groups)) capability.groups = [];
        if (shelfSource !== capability.source) {
            shelfSource = capability.source;
            shelfPositions = Object.create(null);
            focusedShelfId = null;
            hostShelfSelected = null;
            shelfWheelAt = shelfWheelEventAt = shelfWheelDelta = 0;
        }
        var catalogRows = catalogShelfRows(capability);
        var selected = capability.selected;
        if (selected !== hostShelfSelected) {
            hostShelfSelected = selected;
            var matched = catalogRows.filter(function (row) {
                return row.id === selected;
            })[0];
            if (matched) focusedShelfId = matched.id;
        }
        var providerRows = providerShelfRows(
            catalogRows,
            scoped ? libraryProvider : ""
        );
        shelfGroups = catalogRows.concat(providerRows);
        var exists =
            focusedShelfId != null &&
            shelfGroups.some(function (row) {
                return row.id === focusedShelfId;
            });
        if (!exists) {
            var fallback =
                catalogRows.filter(function (row) {
                    return row.id === selected;
                })[0] || shelfGroups[0];
            focusedShelfId = fallback ? fallback.id : null;
        }
        return scoped
            ? shelfGroups.length > 0
            : catalogRows.some(function (row) {
                  return row.id === selected;
              });
    }
    function shelfIndex(): number {
        if (focusedShelfId != null) {
            var focused = shelfGroups.findIndex(function (row) {
                return row.id === focusedShelfId;
            });
            if (focused >= 0) return focused;
        }
        var current = shelves();
        return shelfGroups.findIndex(function (row) {
            return row.kind === "catalog" && row.groupId === current?.selected;
        });
    }
    function shelfPosition(row: any, active: boolean): number {
        if (!row || !row.members.length) return 0;
        var position =
            row.kind === "provider"
                ? Number(shelfPositions[row.id]) || 0
                : active
                  ? Math.max(0, Number(w.selIndex) || 0)
                  : Number(shelfPositions[row.id]) || 0;
        return Math.max(0, Math.min(row.members.length - 1, position));
    }
    function focusedProviderShelf(): any {
        if (!layout?.shelves || !enabled()) return null;
        var index = shelfIndex();
        var row = index >= 0 ? shelfGroups[index] : null;
        if (!row || row.kind !== "provider" || !row.members.length) return null;
        var position = shelfPosition(row, true);
        var item = row.members[position];
        return item ? { item: item, position: position, row: row } : null;
    }
    function heroItemCurrent(item: any): boolean {
        var provider = focusedProviderShelf();
        if (provider) return provider.item === item;
        return rows[Number(w.selIndex)] === item;
    }
    function shelfCurrent(owner: any): boolean {
        return !!(
            layout?.shelves &&
            enabled() &&
            !locked() &&
            owner &&
            owner === foreground() &&
            owner.model.render === formatter &&
            shelves()?.source === shelfSource
        );
    }
    function activateProviderItem(row: any, position: number): void {
        if (
            !shelfCurrent(foreground()) ||
            !row ||
            row.kind !== "provider" ||
            !providerCatalog
        )
            return;
        if (position < 0 || position >= row.members.length || position % 1)
            return;
        var item = row.members[position];
        if (!item || !item.providerId || !item.itemId) return;
        // The browse model validates membership and hands the canonical
        // { providerId, itemId, kind } reference to the host playback hook.
        if (typeof providerCatalog.play === "function") {
            providerCatalog.play(item.providerId, item.itemId, item.kind);
            return;
        }
        if (typeof w.__ottModernPlayItem === "function")
            w.__ottModernPlayItem({
                itemId: item.itemId,
                kind: item.kind === "media" ? "media" : "live",
                providerId: item.providerId,
            });
    }
    function selectShelf(group: any, position: number, activate = false): void {
        var owner = foreground();
        if (!shelfCurrent(owner) || !group?.members.length) return;
        var index = Math.max(0, Math.min(group.members.length - 1, position));
        if (group.kind === "provider") {
            var previous =
                    typeof shelfPositions[group.id] === "number"
                        ? shelfPositions[group.id]
                        : 0,
                previousFocused = focusedShelfId;
            shelfPositions[group.id] = index;
            focusedShelfId = group.id;
            if (
                (previous !== index || previousFocused !== group.id) &&
                w.isListVisible &&
                typeof w.showPage === "function"
            )
                w.showPage(true);
            if (!shelfCurrent(foreground())) return;
            focusContent();
            if (activate) activateProviderItem(group, index);
            return;
        }
        var capability = shelves(),
            source = capability.source,
            item = group.members[index];
        focusedShelfId = group.id;
        shelfPositions[group.id] = index;
        // The host selects the occurrence, including its category and owned
        // detail/action callbacks. Modern never starts a decoder itself.
        if (capability.focus(group.id, index) !== true) return;
        var nextOwner = foreground(),
            next = shelves();
        if (
            !shelfCurrent(nextOwner) ||
            next.source !== source ||
            next.selected !== group.id ||
            rows[w.selIndex] !== item ||
            w.selIndex !== index
        )
            return;
        hostShelfSelected = next.selected;
        focusedShelfId = group.id;
        focusContent();
        if (activate && typeof w._doKey === "function") w._doKey(w.keys.ENTER);
    }
    function moveShelf(horizontal: number, vertical: number): void {
        var current = shelfIndex();
        if (current < 0) return;
        var group = shelfGroups[current];
        shelfPositions[group.id] =
            group.kind === "provider"
                ? shelfPosition(group, true)
                : Math.max(0, Number(w.selIndex) || 0);
        if (horizontal) {
            var position = Math.max(
                0,
                Math.min(
                    group.members.length - 1,
                    shelfPositions[group.id] + horizontal
                )
            );
            if (position !== shelfPositions[group.id])
                selectShelf(group, position);
        } else if (vertical) {
            var next = Math.max(
                0,
                Math.min(shelfGroups.length - 1, current + vertical)
            );
            if (next === current) return;
            group = shelfGroups[next];
            selectShelf(group, shelfPositions[group.id] || 0);
        }
    }
    function paintShelves(
        container: HTMLElement,
        owner: any,
        restoreFocus = false
    ): boolean {
        if (!layout?.shelves) return false;
        var current = shelfIndex();
        if (current < 0) return false;
        var paintFormatter = formatter,
            paintSource = shelfSource,
            liveCards: any[] = [];
        function currentGuidePaint(): boolean {
            return (
                formatter === paintFormatter &&
                shelfSource === paintSource &&
                shelfCurrent(owner)
            );
        }
        function updateProgramme(entry: any): boolean {
            if (
                !container.contains(entry.card) ||
                paintFormatter.__ottCatalog.row(entry.id) !== entry.channel
            )
                return false;
            var channel = entry.channel,
                now = Date.now() / 1000,
                programme = entry.card.querySelector(".modern-programme"),
                progress = entry.card.querySelector(".modern-progress > span");
            if (programme)
                programme.textContent =
                    !channel.outdated && channel.time_to >= now
                        ? text(channel.name)
                        : "";
            if (progress)
                progress.style.width =
                    (channel.time_to > channel.time
                        ? Math.max(
                              0,
                              Math.min(
                                  100,
                                  ((now - channel.time) /
                                      (channel.time_to - channel.time)) *
                                      100
                              )
                          )
                        : 0) + "%";
            return true;
        }
        function guideChanged(id: any): void {
            if (!currentGuidePaint()) return;
            var updated = false;
            liveCards.forEach(function (entry) {
                if (entry.id === id && updateProgramme(entry)) updated = true;
            });
            // Preserve the host's selected-channel detail refresh. Every shelf
            // occurrence has its own DOM IDs; the host owns the guide consumer.
            if (updated) w.updateChannelListRow?.(id);
        }
        var count = Math.min(layout.shelfCount, shelfGroups.length),
            start = Math.max(
                0,
                Math.min(
                    current > 0 ? current - 1 : 0,
                    shelfGroups.length - count
                )
            );
        if (current >= start + count) start = current;
        container.classList.add("modern-shelves");
        container.style.display = "flex";
        container.style.gridTemplateColumns = "";
        container.style.gridAutoRows = "";
        container.textContent = "";
        for (
            var g = start;
            g < Math.min(shelfGroups.length, start + count);
            g++
        ) {
            var group = shelfGroups[g],
                active = g === current,
                position = shelfPosition(group, active),
                first = Math.floor(position / layout.columns) * layout.columns;
            shelfPositions[group.id] = position;
            var section = w.document.createElement("section"),
                heading = w.document.createElement("h2"),
                track = w.document.createElement("div");
            section.className = "modern-shelf";
            section.setAttribute("role", "group");
            section.setAttribute("aria-label", text(group.name));
            heading.className = "modern-shelf-heading";
            heading.style.height = layout.shelfHeadingHeight + "px";
            heading.textContent = text(group.name);
            var counter = w.document.createElement("span");
            counter.textContent = position + 1 + " / " + group.members.length;
            heading.appendChild(counter);
            track.className = "modern-shelf-track";
            track.style.gridTemplateColumns =
                "repeat(" + layout.columns + ",minmax(0,1fr))";
            track.style.gap = layout.gap + "px";
            for (
                var i = first;
                i < Math.min(first + layout.columns, group.members.length);
                i++
            ) {
                var card = w.document.createElement("div"),
                    item = group.members[i];
                if (group.kind === "provider") {
                    var liveItem = item.kind !== "media";
                    card.id = active
                        ? "modernProviderItem" + i
                        : "modernProviderShelf" + g + "Item" + i;
                    card.className =
                        "modern-card" +
                        (liveItem ? " modern-channel" : "") +
                        (active ? " item" : "");
                    card.setAttribute(
                        "data-modern-kind",
                        liveItem ? "channel" : "media"
                    );
                    card.setAttribute("data-modern-provider", group.providerId);
                    card.setAttribute("role", "option");
                    card.setAttribute("aria-posinset", String(i + 1));
                    card.setAttribute(
                        "aria-setsize",
                        String(group.members.length)
                    );
                    card.setAttribute(
                        "aria-selected",
                        String(active && i === position)
                    );
                    card.setAttribute("data-modern-shelf", group.domId);
                    card.setAttribute("data-modern-position", String(i));
                    card.tabIndex = active && i === position ? 0 : -1;
                    card.style.height = layout.cellHeight + "px";
                    card.innerHTML = renderProviderCard(item, group, i) || "";
                    card.classList.toggle(
                        "ott-selected",
                        active && i === position
                    );
                    track.appendChild(card);
                    continue;
                }
                var catalog = paintFormatter.__ottCatalog,
                    channel = catalog?.row(item),
                    live = channel && !channel.__ottMediaItem;
                card.id = active ? "it" + i : "modernShelf" + g + "Item" + i;
                card.className =
                    "modern-card" +
                    (live ? " modern-channel" : "") +
                    (active ? " item" : "");
                card.setAttribute(
                    "data-modern-kind",
                    live ? "channel" : "media"
                );
                card.setAttribute("role", "option");
                card.setAttribute("aria-posinset", String(i + 1));
                card.setAttribute("aria-setsize", String(group.members.length));
                card.setAttribute(
                    "aria-selected",
                    String(active && i === position)
                );
                card.setAttribute("data-modern-shelf", group.domId);
                card.setAttribute("data-modern-position", String(i));
                if (active) card.setAttribute("data-idx", String(i));
                card.tabIndex = active && i === position ? 0 : -1;
                card.style.height = layout.cellHeight + "px";
                // current() retains the first callback for this channel until
                // showPage cancels the old page. Register before the formatter
                // so duplicate visible occurrences share one guarded update.
                if (live) w.__ottClassicGuide?.current(item, guideChanged);
                paintFormatter(item, i);
                card.innerHTML = render(item, i) || "";
                card.classList.toggle("ott-selected", active && i === position);
                card.classList.toggle(
                    "ott-playing",
                    !!catalog?.playing?.(item)
                );
                if (live) {
                    var programme = card.querySelector(".modern-programme"),
                        progress = card.querySelector(
                            ".modern-progress > span"
                        );
                    if (programme) programme.id = card.id + "Programme";
                    if (progress) progress.id = card.id + "Progress";
                    liveCards.push({ card: card, channel: channel, id: item });
                }
                track.appendChild(card);
            }
            section.appendChild(heading);
            section.appendChild(track);
            container.appendChild(section);
        }
        liveCards.forEach(updateProgramme);
        decorateArtwork(container);
        w.listPageSize = layout.columns;
        w.__ottListRowH = layout.cellHeight;
        w.__ottAccessibility?.select(container, w.selIndex, restoreFocus);
        syncScreen();
        return true;
    }
    function shelfPointer(event: any, activate: boolean): boolean {
        if (!layout?.shelves || !enabled()) return false;
        event.preventDefault();
        event.stopImmediatePropagation();
        var owner = foreground();
        if (!shelfCurrent(owner)) return true;
        var node = event.target?.closest?.("[data-modern-shelf]");
        if (!node || !w.document.getElementById("listIn")?.contains(node))
            return true;
        var id = node.getAttribute("data-modern-shelf"),
            position = Number(node.getAttribute("data-modern-position")),
            group = shelfGroups.find(function (row) {
                return row.domId === id;
            });
        if (
            !group ||
            position < 0 ||
            position >= group.members.length ||
            position % 1
        )
            return true;
        var focused = shelfGroups[shelfIndex()],
            selectedCard = !!(
                focused &&
                focused.id === group.id &&
                position === shelfPosition(focused, true)
            );
        selectShelf(group, position, activate || selectedCard);
        return true;
    }
    function shelfWheel(event: any): boolean {
        if (!layout?.shelves || !enabled()) return false;
        if (event.ctrlKey) return true;
        event.preventDefault();
        event.stopPropagation();
        if (!shelfCurrent(foreground())) return true;
        var delta =
            Number(event.deltaY || event.detail || -event.wheelDelta) || 0;
        if (!delta) return true;
        var now = Date.now();
        if (now - shelfWheelAt < 160) return true;
        if (
            now - shelfWheelEventAt > 600 ||
            Math.sign(delta) !== Math.sign(shelfWheelDelta)
        )
            shelfWheelDelta = 0;
        shelfWheelEventAt = now;
        shelfWheelDelta +=
            delta *
            (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
        if (Math.abs(shelfWheelDelta) >= 24) {
            shelfWheelAt = now;
            moveShelf(0, shelfWheelDelta > 0 ? 1 : -1);
            shelfWheelDelta = 0;
        }
        return true;
    }
    function shelfInput(event: any): void {
        if (
            !shelfInputTarget?.contains(event.target) ||
            w.__ottTauriSuppressClick
        )
            return;
        if (/wheel|DOMMouseScroll/.test(event.type)) {
            if (shelfWheel(event)) event.stopImmediatePropagation();
        } else if (
            event.type === "click" ||
            event.keyCode === 13 ||
            event.keyCode === 32
        ) {
            shelfPointer(
                event,
                event.type === "keydown" ||
                    event.ottNativeListTap === true ||
                    w.ott_device === "lg/webos" ||
                    w.ott_device === "lg/netcast"
            );
        }
    }
    function bindShelfInput(container: HTMLElement | null): void {
        var parent = container?.parentElement || null;
        if (shelfInputTarget === container && shelfInputParent === parent)
            return;
        ["click", "keydown", "wheel", "mousewheel", "DOMMouseScroll"].forEach(
            function (name) {
                shelfInputParent?.removeEventListener(name, shelfInput, true);
                parent?.addEventListener(name, shelfInput, true);
            }
        );
        shelfInputTarget = container;
        shelfInputParent = parent;
    }
    function prepare(
        items: any[],
        render: any,
        container: HTMLElement | null
    ): any {
        var nextArtworkSource = render?.__ottCatalog?.channelSource
            ? catalogShelves(render)?.source || render
            : render?.__ottCatalog?.shelves?.source || render;
        if (artworkSource !== nextArtworkSource) artworkLoader?.reset();
        artworkSource = nextArtworkSource;
        reset(container);
        rows = items;
        formatter = render;
        if (!enabled() || !container || !render) {
            removeShell();
            return null;
        }
        bindShelfInput(container);
        var menu = !(render.__ottCatalog || render.__ottMediaRows);
        if (menu) providerCatalog?.cancelPending?.();
        else {
            providerPreparing = true;
            try {
                ensureProviderCatalog();
                if (
                    libraryProvider &&
                    providerCatalog &&
                    !providerCatalog.active().some(function (folder: any) {
                        return folder.id === libraryProvider;
                    })
                )
                    libraryProvider = "";
                providerCatalog?.loadVisible?.();
                providerSignature = providerShelvesSignature();
            } finally {
                providerPreparing = false;
                providerRepaintPending = false;
            }
        }
        // Choose one shape per source formatter, never from selection. Mixed
        // Favorites must not jump between rows and cards on page changes.
        if (!menu && shapeFormatter !== render) {
            libraryProvider = "";
            var sample: any = null;
            for (var at = 0; at < Math.min(items.length, 16) && !sample; at++)
                sample = project(items[at]);
            shapeGrid = !!(
                render.__ottCatalog?.kind === "mixed" ||
                render.__ottMediaRows ||
                (sample && sample.media)
            );
            if (sample || render.__ottMediaRows) shapeFormatter = render;
        }
        syncScreen();
        var grid = !menu && shapeGrid;
        var categoryShelves = grid && prepareShelves();
        shellParent?.classList.toggle("modern-has-shelves", !!categoryShelves);
        var scale = Math.max(
            0.7,
            Math.min(2, Number(w.sUiFontScale || 100) / 100)
        );
        // clientWidth/clientHeight include the Classic theme's inline padding.
        // Grid tracks occupy the content box; counting that padding again can
        // clip the final row and leave the host retrying its layout forever.
        var style = w.getComputedStyle ? w.getComputedStyle(container) : null;
        function inset(name: string): number {
            return style ? parseFloat(style[name]) || 0 : 0;
        }
        var width = Math.max(
            1,
            (container.clientWidth || w.innerWidth * 0.55) -
                inset("paddingLeft") -
                inset("paddingRight")
        );
        var height = Math.max(
            1,
            (container.clientHeight || w.innerHeight * 0.7) -
                inset("paddingTop") -
                inset("paddingBottom")
        );
        var gap = Math.max(8, Math.round((w.innerWidth / 1920) * 30));
        var cardWidth = Math.max(128, (w.innerWidth / 1920) * 250) * scale;
        var columns = grid
            ? Math.max(
                  1,
                  Math.min(8, Math.floor((width + gap) / (cardWidth + gap)))
              )
            : 1;
        var cellWidth = Math.max(
            1,
            Math.floor((width - gap * (columns - 1) - 2) / columns)
        );
        // Home keeps one landscape shelf below the hero. Library is a poster
        // grid; neither presentation changes the catalogue or current selection.
        var home = grid && homeView();
        // The caption occupies two title lines plus one meta line and its
        // padding. Reserve that shared height for media and channel cards
        // rather than stretching a row over the remaining viewport.
        var captionHeight = grid
            ? Math.max(52 * scale, (parseFloat(style?.fontSize) || 0) * 4.6)
            : 52 * scale;
        var preferredHeight = grid
            ? (cellWidth - (home ? 0 : 2)) * (home ? 0.5625 : 1.5) +
              captionHeight +
              (home ? 0 : 2)
            : (menu ? 50 : 84) * Math.max(0.75, w.innerHeight / 720) * scale;
        while (grid && !home && preferredHeight > height && columns < 8) {
            columns++;
            cellWidth = Math.max(
                1,
                Math.floor((width - gap * (columns - 1) - 2) / columns)
            );
            preferredHeight = (cellWidth - 2) * 1.5 + captionHeight + 2;
        }
        var count = Math.max(
            1,
            Math.min(
                home ? 1 : grid ? 2 : 12,
                Math.floor((height + gap) / (preferredHeight + gap))
            )
        );
        var cellHeight = Math.max(
            1,
            Math.floor((height - gap * (count - 1) - 2) / count)
        );
        if (grid && !home)
            cellHeight = Math.min(cellHeight, Math.ceil(preferredHeight));
        var shelfHeadingHeight = 32 * scale;
        // Keep the shared home-shelf height budget: one landscape card and
        // its heading must still let two category shelves share a 720p home.
        var shelfCardHeight = 110 * scale;
        // The shared category heading still names this single visible shelf.
        // Give a short viewport to its cards instead of clipping them below a
        // duplicate heading, especially at the largest interface text scale.
        var compactShelf =
            categoryShelves && height < shelfHeadingHeight + shelfCardHeight;
        if (compactShelf) shelfHeadingHeight = 0;
        var shelfCount = categoryShelves
            ? Math.max(
                  1,
                  Math.min(
                      2,
                      shelfGroups.length,
                      Math.floor(
                          (height + gap) /
                              (shelfCardHeight + shelfHeadingHeight + gap)
                      )
                  )
              )
            : 0;
        if (categoryShelves)
            cellHeight = Math.max(
                1,
                Math.floor(
                    (height - gap * (shelfCount - 1)) / shelfCount -
                        shelfHeadingHeight
                )
            );
        container.classList.toggle("modern-shelf-compact", !!compactShelf);
        layout = {
            cellHeight: cellHeight,
            cellWidth: cellWidth,
            columns: columns,
            gap: gap,
            grid: grid,
            home: home,
            menu: menu,
            pageSize: columns * count,
            shelfCount: shelfCount,
            shelfHeadingHeight: shelfHeadingHeight,
            shelves: categoryShelves,
        };
        if (menu) container.classList.add("modern-options");
        else
            container.classList.add(
                "modern-catalog",
                grid ? "modern-grid" : "modern-live"
            );
        container.style.display = "grid";
        container.style.gridTemplateColumns =
            "repeat(" + columns + ", minmax(0, 1fr))";
        container.style.gridAutoRows = cellHeight + "px";
        container.style.gap = gap + "px";
        return layout;
    }
    function render(item: any, index: number): string | null {
        if (!layout || layout.menu || !enabled()) return null;
        var row = project(item);
        if (!row) return null;
        var image = row.image
            ? '<img alt="" loading="lazy" decoding="async" data-modern-artwork="' +
              escape(row.image) +
              '">'
            : "";
        var art =
            '<span class="modern-art"><span class="modern-art-fallback" aria-hidden="true">' +
            escape((row.title || "?").slice(0, 1)) +
            "</span>" +
            image +
            "</span>";
        var programme = row.media
            ? '<span class="modern-meta">' + escape(row.meta) + "</span>"
            : '<span class="modern-meta modern-programme" id="pn' +
              escape(item) +
              '">' +
              escape(row.meta) +
              "</span>";
        return (
            '<span class="modern-number">' +
            (index + 1) +
            "</span>" +
            art +
            '<span class="modern-copy"><span class="modern-title">' +
            escape(row.title) +
            "</span>" +
            programme +
            "</span>" +
            (!row.media
                ? '<span class="modern-progress"><span id="pr' +
                  escape(item) +
                  '"></span></span>'
                : "")
        );
    }
    function renderProviderCard(ref: any, row: any, index: number): string {
        var projected = projectProvider(ref, row);
        var image = projected.image
            ? '<img alt="" loading="lazy" decoding="async" data-modern-artwork="' +
              escape(projected.image) +
              '">'
            : "";
        var art =
            '<span class="modern-art"><span class="modern-art-fallback" aria-hidden="true">' +
            escape((projected.title || "?").slice(0, 1)) +
            "</span>" +
            image +
            "</span>";
        return (
            '<span class="modern-number">' +
            (index + 1) +
            "</span>" +
            art +
            '<span class="modern-copy"><span class="modern-title">' +
            escape(projected.title) +
            '</span><span class="modern-meta">' +
            escape(projected.meta) +
            "</span></span>" +
            (!projected.media
                ? '<span class="modern-progress"><span></span></span>'
                : "")
        );
    }
    function decorateArtwork(container: HTMLElement): void {
        if (artworkLoader) artworkLoader.decorate(container);
        else {
            var images = container.querySelectorAll("img[data-modern-artwork]");
            for (var i = 0; i < images.length; i++) {
                var image = images[i] as HTMLImageElement;
                image.onerror = function () {
                    this.style.display = "none";
                };
                image.src = image.getAttribute("data-modern-artwork") || "";
            }
        }
    }
    function decorate(
        container: HTMLElement,
        start: number,
        end: number
    ): void {
        if (!layout) return;
        for (var index = start; index < end; index++) {
            var element = w.document.getElementById("it" + index);
            var row = layout.menu ? null : project(rows[index]);
            if (!element || (!layout.menu && !row)) continue;
            if (layout.menu) element.classList.add("modern-option");
            else {
                element.classList.add("modern-card");
                element.classList.toggle(
                    "modern-channel",
                    !!(row && !row.media)
                );
                if (row)
                    element.setAttribute(
                        "data-modern-kind",
                        row.media ? "media" : "channel"
                    );
            }
            element.classList.toggle("ott-playing", !!(row && row.playing));
            element.style.width = "100%";
            element.style.height = layout.cellHeight + "px";
            element.style.minHeight = "0";
            element.style.maxHeight = layout.cellHeight + "px";
            element.style.lineHeight = "normal";
            if (layout.menu) continue;
            if (!row.media && row.channel) {
                var channel = row.channel,
                    fill = element.querySelector(".modern-progress > span");
                if (fill)
                    fill.style.width =
                        (channel.time_to > channel.time
                            ? Math.max(
                                  0,
                                  Math.min(
                                      100,
                                      ((Date.now() / 1000 - channel.time) /
                                          (channel.time_to - channel.time)) *
                                          100
                                  )
                              )
                            : 0) + "%";
            }
        }
        decorateArtwork(container);
    }
    function beforeDetail(): HTMLElement | null {
        var row =
                layout &&
                enabled() &&
                w.selIndex >= 0 &&
                w.selIndex < rows.length
                    ? project(rows[w.selIndex])
                    : null,
            element = w.document.getElementById("listDetail");
        if (!element || !row || !row.media) {
            clearDetail();
            return null;
        }
        // Set typography before the shared renderer measures its description.
        element.classList.add("modern-detail");
        return element;
    }
    function detail(): void {
        syncControls();
        updateHero();
        var element = beforeDetail();
        if (!element) return;
        // Keep the shared detail DOM and its controls/owned callbacks intact.
        // In particular switching presentation must not re-run preview playback.
        var title = element.querySelector("#_name");
        var description = element.querySelector("#_prd");
        var image = element.querySelector("img");
        if (title) title.classList.add("modern-detail-title");
        if (description) description.classList.add("modern-description");
        if (image) image.classList.add("modern-detail-art");
    }
    function reflowDetail(): void {
        if (
            !w.isListVisible ||
            !formatter ||
            !(formatter.__ottCatalog || formatter.__ottMediaRows) ||
            !w.$
        )
            return;
        var element = w.document.getElementById("listDetail");
        var description = element && element.querySelector("#_prd");
        if (!description) return;
        var $ = w.$,
            body = $(description),
            wrapper = $(element).find("#_descr"),
            next = $(element).find("#_nextpr"),
            nextItems = $(element).find("#_nextitems"),
            height = $(element).height() || 0;
        body.stop(true).css("margin-top", 0);
        nextItems.stop(true).css("margin-top", 0);
        var target = "_prd",
            overflow;
        if (wrapper.length) {
            var titleHeight = $(element).find("#_name").outerHeight(true) || 0;
            next.css("max-height", Math.max(0, height - titleHeight) + "px");
            var available =
                w.settings && w.settings.showDescription
                    ? Math.max(
                          0,
                          height - titleHeight - (next.outerHeight(true) || 0)
                      )
                    : 0;
            wrapper.height(available);
            var nextOverflow = (nextItems.height() || 0) - (next.height() || 0);
            if (nextOverflow > 0) {
                target = "_nextitems";
                overflow = nextOverflow;
            } else overflow = (body.height() || 0) + 10 - available;
        } else {
            overflow =
                (body.height() || 0) +
                10 +
                ($(element).find("#mediaPlaybackControls").outerHeight(true) ||
                    0) -
                height;
        }
        // Changing presentation can resize retained text. Renew only its scroll
        // geometry, never the detail callback that also owns preview playback.
        if (typeof w.scrollUp === "function")
            w.scrollUp(target, overflow, 5000);
    }
    function activeGrid(owner: any): boolean {
        return !!(
            enabled() &&
            layout &&
            layout.grid &&
            owner &&
            owner.foreground() &&
            w.isListVisible &&
            owner.model.render === formatter
        );
    }
    function touchMetrics(owner: any): any {
        if (shelfCurrent(owner))
            return {
                current: shelfTouch.touchCurrent,
                height: layout.cellHeight + layout.gap,
                modern: w.__ottModernUi,
                move: shelfTouch.moveTouch,
                shelves: true,
                source: shelfSource,
                stride: 1,
            };
        return activeGrid(owner)
            ? { height: layout.cellHeight + layout.gap, stride: layout.columns }
            : null;
    }
    function navigation(command: any, owner: any): boolean {
        if (
            !enabled() ||
            !owner ||
            !owner.foreground() ||
            !w.isListVisible ||
            owner.model.render !== formatter ||
            locked()
        )
            return false;
        if (providerRailFocus >= 0 && shell && providerRailAvailable()) {
            if (command.id === "left" || command.id === "right") {
                focusProviderRail(
                    providerRailFocus + (command.id === "left" ? -1 : 1)
                );
                return true;
            }
            if (command.id === "accept") {
                openProviderFolder(providerRailFocus);
                return true;
            }
            if (command.id === "up") {
                providerRailFocus = -1;
                shellParent?.classList.remove("modern-provider-focused");
                if (heroActions.length) focusHero(0);
                else focusRail(0);
                syncProviderRail();
                return true;
            }
            if (
                command.id === "down" ||
                command.id === "back" ||
                command.id === "exit"
            ) {
                providerRailFocus = -1;
                shellParent?.classList.remove("modern-provider-focused");
                syncProviderRail();
                focusContent();
                return true;
            }
            return false;
        }
        if (heroFocus >= 0 && shell) {
            if (command.id === "left" || command.id === "right") {
                focusHero(heroFocus + (command.id === "left" ? -1 : 1));
                return true;
            }
            if (command.id === "accept") {
                (
                    shell.querySelectorAll(".modern-hero-action")[
                        heroFocus
                    ] as HTMLElement
                )?.click();
                return true;
            }
            if (command.id === "up") {
                focusRail(0);
                return true;
            }
            if (
                command.id === "down" ||
                command.id === "back" ||
                command.id === "exit"
            ) {
                focusContent();
                return true;
            }
        }
        if (railFocus >= 0 && shell) {
            if (command.id === "left" || command.id === "right") {
                focusRail(railFocus + (command.id === "left" ? -1 : 1));
                return true;
            }
            if (command.id === "accept") {
                invokeAction(railFocus, command.event);
                return true;
            }
            if (
                command.id === "down" ||
                command.id === "back" ||
                command.id === "exit"
            ) {
                if (command.id === "down" && homeView() && heroActions.length)
                    focusHero(0);
                else focusContent();
                return true;
            }
            return command.id === "up";
        }
        var selected = Math.max(0, Number(w.selIndex) || 0);
        if (shelfCurrent(owner)) {
            var shelfRow = shelfGroups[shelfIndex()];
            if (shelfRow && shelfRow.kind === "provider") {
                if (command.id === "accept" || command.id === "play") {
                    // Provider preview rows own their activation because the host
                    // selection still points at the active catalogue occurrence.
                    activateProviderItem(
                        shelfRow,
                        shelfPosition(shelfRow, true)
                    );
                    return true;
                }
                if (
                    /^(info|picture-in-picture|stop|pause|guide|red|blue|yellow|tools|favorites)$/.test(
                        command.id
                    )
                )
                    return true;
            }
            if (command.id === "up" && shelfIndex() === 0) {
                if (providerRailAvailable()) {
                    focusProviderRail(railIndex());
                    return true;
                }
                if (heroActions.length) focusHero(0);
                else focusRail(0);
                return true;
            }
            if (
                [
                    "left",
                    "right",
                    "up",
                    "down",
                    "channel-up",
                    "channel-down",
                    "forward",
                    "rewind",
                    "next",
                    "previous",
                ].indexOf(command.id) >= 0
            ) {
                var horizontal =
                    command.id === "left" ? -1 : command.id === "right" ? 1 : 0;
                moveShelf(
                    horizontal,
                    horizontal
                        ? 0
                        : ["up", "channel-up", "rewind", "previous"].indexOf(
                                command.id
                            ) >= 0
                          ? -1
                          : 1
                );
                return true;
            }
        }
        var pageSize = Math.max(
            1,
            layout?.pageSize || Number(w.listPageSize) || 1
        );
        var pageStart = Math.floor(selected / pageSize) * pageSize;
        var firstVisibleRow = selected - pageStart < (layout?.columns || 1);
        // Linear lists must traverse page boundaries before entering navigation.
        var navigationEdge = activeGrid(owner)
            ? firstVisibleRow
            : selected === 0;
        if (shell && actions.length && command.id === "up" && navigationEdge) {
            if (providerRailAvailable()) focusProviderRail(railIndex());
            else if (homeView() && heroActions.length) focusHero(0);
            else {
                var active = actions
                    .map(function (action) {
                        return !!action.active;
                    })
                    .indexOf(true);
                focusRail(active >= 0 ? active : 0);
            }
            return true;
        }
        if (!activeGrid(owner)) return false;
        var delta =
            command.id === "left"
                ? -1
                : command.id === "right"
                  ? 1
                  : command.id === "up"
                    ? -layout.columns
                    : command.id === "down"
                      ? layout.columns
                      : 0;
        if (!delta) return false;
        var current = Number(w.selIndex) || 0;
        var next = Math.max(0, Math.min(rows.length - 1, current + delta));
        if (next !== current && typeof w.changeSelect === "function")
            w.changeSelect(next - current);
        return true;
    }
    function refresh(): void {
        // Repaint only. Do not close the screen, reload the source or touch the decoder.
        var player = w.__ottModernPlayer;
        if (player && typeof player.refresh === "function") player.refresh();
        if (!enabled()) {
            reset(w.document.getElementById("listIn"));
            removeShell();
        }
        if (w.isListVisible && typeof w.showPage === "function")
            w.showPage(true);
        if (enabled()) {
            syncScreen();
            detail();
        }
        reflowDetail();
    }
    var previousFavoriteToggle = (w as any).__ottToggleKeyboardFavorite;
    if (typeof previousFavoriteToggle === "function")
        (w as any).__ottToggleKeyboardFavorite = function (): boolean {
            var owner = foreground();
            return (
                (shelfCurrent(owner) && !!focusedProviderShelf()) ||
                previousFavoriteToggle()
            );
        };
    return {
        beforeDetail: beforeDetail,
        decorate: decorate,
        detail: detail,
        hide: function (): void {
            bindShelfInput(null);
            artworkLoader?.reset();
            providerPreparing = false;
            providerRepaintPending = false;
            providerCatalog?.cancelPending?.();
            libraryProvider = "";
            railFocus = -1;
            heroFocus = -1;
            providerRailFocus = -1;
            shellParent?.classList.remove(
                "modern-rail-focused",
                "modern-provider-focused"
            );
        },
        moveTouch: shelfTouch.moveTouch,
        navigation: navigation,
        paintShelves: paintShelves,
        prepare: prepare,
        refresh: refresh,
        render: render,
        shelfPointer: shelfPointer,
        shelfWheel: shelfWheel,
        supported: supported,
        syncScreen: syncScreen,
        touchCurrent: shelfTouch.touchCurrent,
        touchMetrics: touchMetrics,
    };
}
(window as any).__ottModernUiFactory = createModernInterface;
(window as any).__ottModernUi = createModernInterface(window);
(window as any).__ottModernPlayer =
    typeof (window as any).__ottModernPlayerFactory === "function"
        ? (window as any).__ottModernPlayerFactory(window)
        : null;
