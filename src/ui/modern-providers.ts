/** Client-side multi-provider browse adapter for the Modern interface.
 * Provider folders, canonical item identity, lazy bounded catalog loads and
 * navigation. It owns no playback: opening an item dispatches its provider
 * identity to the host's canonical driver.
 */
interface ModernProviderFolderLike {
    enabled?: boolean;
    id: string;
    kind?: string;
    label: string;
    visible?: boolean;
}
interface ModernProviderItemLike {
    categoryId?: string;
    itemId: string;
    kind?: string;
    locator?: string;
    logo?: string;
    providerId: string;
    title: string;
}
interface ModernProviderShelfPageLike {
    categoryId?: string;
    items?: any[];
    label?: string;
}
interface ModernProviderPageLike {
    shelves?: ModernProviderShelfPageLike[];
}
function modernProviderTrim(value: any, maximum: number): string {
    return String(value == null ? "" : value)
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, maximum);
}
function modernProviderValidId(value: any): boolean {
    return (
        typeof value === "string" &&
        value.length > 0 &&
        value.length <= 128 &&
        !/[\u0000-\u001f\u007f]/.test(value)
    );
}
function normalizeModernProviderFolders(folders: any): any[] {
    var seen: any = Object.create(null),
        result: any[] = [];
    if (!Array.isArray(folders)) return result;
    for (var i = 0; i < folders.length && result.length < 64; i++) {
        var folder = folders[i];
        if (!folder || !modernProviderValidId(folder.id) || seen[folder.id])
            continue;
        seen[folder.id] = true;
        var label = modernProviderTrim(
            folder.label == null ? folder.id : folder.label,
            128
        );
        result.push({
            enabled: folder.enabled !== false,
            id: folder.id,
            kind: modernProviderTrim(folder.kind || "", 32),
            label: label || folder.id,
            visible: folder.visible !== false,
        });
    }
    return result;
}
function activeModernProviderFolders(folders: any): any[] {
    return normalizeModernProviderFolders(folders).filter(function (folder) {
        return folder.enabled && folder.visible;
    });
}
function orderModernProviderFolders(folders: any, order: any): any[] {
    var normalized = normalizeModernProviderFolders(folders),
        byId: any = Object.create(null),
        seen: any = Object.create(null),
        result: any[] = [];
    normalized.forEach(function (folder) {
        byId[folder.id] = folder;
    });
    (Array.isArray(order) ? order : []).forEach(function (id) {
        if (typeof id === "string" && byId[id] && !seen[id]) {
            seen[id] = true;
            result.push(byId[id]);
        }
    });
    normalized.forEach(function (folder) {
        if (!seen[folder.id]) result.push(folder);
    });
    return result;
}
function modernProviderStateLabel(state: string, count: number): string {
    if (state === "loading") return "Loading…";
    if (state === "ready") return count ? String(count) : "Ready";
    if (state === "empty") return "Empty";
    if (state === "auth_required") return "Sign in required";
    if (state === "offline") return "Offline";
    if (state === "error") return "Unavailable";
    return "Ready to load";
}
/** Discover enabled provider folders using the active host configuration. */
function discoverModernProviderFolders(host: any): any[] {
    var supplied = host && host.__ottModernProviderFolders;
    if (typeof supplied === "function") supplied = supplied();
    if (Array.isArray(supplied))
        return orderModernProviderFolders(
            supplied,
            host && host.__ottModernProviderOrder
        );
    var profiles = (host && host.__ottProviderDriverProfiles) || [],
        allowed = host && host.providerIds,
        configuredKeys: any = {
            m3u: ["m3um3uArr"],
            offline: ["offlineProfiles"],
            plex: ["plexcfg"],
            stalker: ["stalkerstalker_data"],
            torrent: ["torrentcfg"],
            vportal: ["vportalprofiles"],
            xtream: ["xtreamxtream_data"],
        },
        active = "",
        recent: any[] = [];
    try {
        active = String(host.stbGetItem("ottplayprov") || "");
        recent = JSON.parse(host.stbGetItem("ottplayprovs") || "[]");
        if (!Array.isArray(recent)) recent = [];
    } catch (_) {}
    var folders: any[] = [];
    profiles.forEach(function (profile: any) {
        if (!profile || !modernProviderValidId(profile.id)) return;
        if (Array.isArray(allowed) && allowed.indexOf(profile.id) === -1)
            return;
        var keys = configuredKeys[profile.id] || [],
            configured = profile.kind === "offline";
        for (var i = 0; i < keys.length && !configured; i++) {
            try {
                var value = host.stbGetItem(keys[i]);
                if (value != null && value !== "" && value !== "null")
                    configured = true;
            } catch (_) {}
        }
        if (
            !configured &&
            active !== profile.id &&
            recent.indexOf(profile.id) === -1
        )
            return;
        folders.push({
            enabled: true,
            id: profile.id,
            kind: profile.kind || "",
            label: profile.title || profile.id,
            visible: true,
        });
    });
    return orderModernProviderFolders(
        folders,
        host && host.__ottModernProviderOrder
    );
}
function modernProviderPageFromCatalog(catalog: any): any {
    if (!catalog || !Array.isArray(catalog.ids)) return { shelves: [] };
    var groups: any = Object.create(null),
        order: string[] = [],
        categoryOf: any = Object.create(null);
    if (catalog.groupOrder && catalog.groups) {
        catalog.groupOrder.forEach(function (name: string) {
            if (Array.isArray(catalog.groups[name])) {
                categoryOf[name] = catalog.groups[name];
                order.push(name);
            }
        });
    }
    catalog.ids.forEach(function (id: any) {
        var channel = catalog.channels && catalog.channels[id];
        if (!channel) return;
        var category =
            (channel.category && channel.category.name) ||
            channel.__ottMediaCollection ||
            "All";
        category = modernProviderTrim(category, 128) || "All";
        if (!categoryOf[category]) {
            categoryOf[category] = [];
            order.push(category);
        }
        categoryOf[category].push(id);
    });
    return {
        shelves: order.map(function (name: string) {
            return {
                categoryId: name,
                items: (categoryOf[name] || []).map(function (id: any) {
                    var channel = catalog.channels[id] || {};
                    return {
                        itemId: String(
                            channel.itemId != null ? channel.itemId : id
                        ),
                        kind:
                            channel.__ottMediaItem ||
                            channel.__ottMediaCategories
                                ? "media"
                                : "live",
                        locator: channel.url || "",
                        logo: channel.logo || channel.icon || "",
                        title:
                            channel.channel_name || channel.name || String(id),
                    };
                }),
                label: name,
            };
        }),
    };
}
function createModernProviderCatalog(host: any, options?: any) {
    options = options || {};
    var maxShelves = Number(options.maxShelves) > 0 ? options.maxShelves : 64,
        maxItemsPerShelf =
            Number(options.maxItemsPerShelf) > 0
                ? options.maxItemsPerShelf
                : 500,
        maxItemsPerProvider =
            Number(options.maxItemsPerProvider) > 0
                ? options.maxItemsPerProvider
                : 2000,
        maxConcurrent =
            Number(options.maxConcurrent) > 0
                ? Math.min(4, Number(options.maxConcurrent))
                : 2,
        folders = orderModernProviderFolders(
            options.folders || discoverModernProviderFolders(host),
            options.order
        ),
        statuses: any = Object.create(null),
        pages: any = Object.create(null),
        activePages: any = Object.create(null),
        pending: any = Object.create(null),
        queue: string[] = [],
        running = 0,
        disposed = false;
    function changed(): void {
        if (typeof options.onChange !== "function") return;
        try {
            options.onChange();
        } catch (_) {}
    }
    function folderById(id: string): any {
        for (var i = 0; i < folders.length; i++)
            if (folders[i].id === id) return folders[i];
        return null;
    }
    function statusOf(id: string): any {
        if (!statuses[id])
            statuses[id] = {
                itemCount: 0,
                message: "",
                providerId: id,
                revision: 0,
                shelfCount: 0,
                state: "idle",
            };
        return statuses[id];
    }
    function loader(): any {
        if (typeof options.load === "function") return options.load;
        if (host && host.__ottProviderDrivers?.previewCatalog)
            return function (providerId: string, done: (value: any) => void) {
                return host.__ottProviderDrivers.previewCatalog(
                    host,
                    providerId,
                    function (result: any) {
                        if (result && result.catalog)
                            done({
                                page: modernProviderPageFromCatalog(
                                    result.catalog
                                ),
                            });
                        else if (result && result.error)
                            done({ error: String(result.error) });
                        else done({ page: { shelves: [] } });
                    }
                );
            };
        return null;
    }
    function setState(id: string, state: string, message?: string): void {
        var status = statusOf(id);
        status.state = state;
        status.message = message || "";
        changed();
    }
    function appendPage(id: string, page: any): void {
        var status = statusOf(id),
            stored: any = Object.create(null),
            shelves: any[] = [],
            identities: any = Object.create(null),
            items: any = (page && page.shelves) || [],
            total = 0;
        for (
            var index = 0;
            index < items.length && shelves.length < maxShelves;
            index++
        ) {
            var input = items[index];
            if (!input || !Array.isArray(input.items)) continue;
            var categoryId =
                    modernProviderTrim(input.categoryId || "default", 128) ||
                    "default",
                label =
                    modernProviderTrim(input.label || categoryId, 128) ||
                    categoryId,
                shelf: any[] = [];
            for (
                var position = 0;
                position < input.items.length &&
                shelf.length < maxItemsPerShelf &&
                total < maxItemsPerProvider;
                position++
            ) {
                var raw = input.items[position];
                if (!raw) continue;
                var itemId = String(
                        raw.itemId != null ? raw.itemId : raw.id || ""
                    ),
                    kind = raw.kind === "media" ? "media" : "live";
                if (!itemId || itemId.length > 256) continue;
                var key = kind + ":" + itemId;
                if (identities[key]) continue;
                identities[key] = true;
                var ref: any = {
                    categoryId: categoryId,
                    itemId: itemId,
                    kind: kind,
                    locator: String(raw.locator || "").slice(0, 4096),
                    logo: String(raw.logo || "").slice(0, 2048),
                    providerId: id,
                    title:
                        modernProviderTrim(raw.title || itemId, 512) || itemId,
                };
                stored[key] = ref;
                shelf.push(ref);
                total++;
            }
            if (shelf.length)
                shelves.push({
                    categoryId: categoryId,
                    id: id + "/" + categoryId,
                    items: shelf,
                    label: label,
                    providerId: id,
                });
        }
        pages[id] = shelves;
        activePages[id] = stored;
        status.itemCount = total;
        status.shelfCount = shelves.length;
        status.revision++;
        setState(id, total ? "ready" : "empty");
    }
    function finish(id: string, entry: any, result: any): void {
        if (pending[id] !== entry) return;
        delete pending[id];
        if (running > 0) running--;
        if (disposed) return;
        if (entry.token !== statusOf(id).revision) {
            // A cancel or newer load superseded this result.
            if (result && result.error) setState(id, "idle");
            pump();
            return;
        }
        if (!result) setState(id, "error");
        else if (result.error) {
            var error = String(result.error),
                state =
                    result.state ||
                    (/credential|auth|login|pin|token/i.test(error)
                        ? "auth_required"
                        : /empty/i.test(error)
                          ? "empty"
                          : /offline/i.test(error)
                            ? "offline"
                            : "error");
            setState(id, state, error.slice(0, 512));
        } else appendPage(id, result.page || { shelves: [] });
        pump();
    }
    function start(id: string): void {
        var load = loader();
        var status = statusOf(id);
        if (!load) {
            setState(id, "error", "unavailable");
            return;
        }
        running++;
        status.revision++;
        setState(id, "loading");
        var entry: any = {
            cancel: null,
            finished: false,
            token: status.revision,
        };
        pending[id] = entry;
        try {
            var cancel = load(id, function (result: any) {
                if (entry.finished) return;
                entry.finished = true;
                finish(id, entry, result);
            });
            if (typeof cancel === "function") {
                if (entry.finished) {
                    try {
                        cancel();
                    } catch (_) {}
                } else entry.cancel = cancel;
            }
        } catch (error) {
            entry.finished = true;
            finish(id, entry, { error: "load-failed" });
        }
    }
    function pump(): void {
        while (!disposed && running < maxConcurrent && queue.length) {
            var id = queue.shift()!;
            if (
                !folderById(id) ||
                pending[id] ||
                statusOf(id).state === "ready" ||
                statusOf(id).state === "empty"
            )
                continue;
            start(id);
        }
    }
    function loadProvider(id: string, force?: boolean): boolean {
        if (disposed || !folderById(id) || pending[id]) return false;
        if (!force && statusOf(id).state === "ready") return false;
        if (queue.indexOf(id) !== -1) return true;
        queue.push(id);
        pump();
        return true;
    }
    function cancel(id: string): void {
        var index = queue.indexOf(id);
        if (index !== -1) queue.splice(index, 1);
        var entry = pending[id];
        if (!entry) return;
        delete pending[id];
        entry.finished = true;
        if (running > 0) running--;
        statusOf(id).revision++;
        try {
            if (entry.cancel) entry.cancel();
        } catch (_) {}
        setState(id, "idle");
        pump();
    }
    function cancelPending(): void {
        queue.length = 0;
        var ids = Object.keys(pending);
        for (var i = 0; i < ids.length; i++) cancel(ids[i]);
    }
    function active(): any[] {
        return folders.filter(function (folder) {
            return folder.enabled && folder.visible;
        });
    }
    function loadVisible(): string[] {
        var ids: string[] = [];
        active().forEach(function (folder) {
            if (statusOf(folder.id).state === "idle" && loadProvider(folder.id))
                ids.push(folder.id);
        });
        return ids;
    }
    function shelves(): any[] {
        var result: any[] = [];
        active().forEach(function (folder) {
            var list = pages[folder.id] || [];
            for (var i = 0; i < list.length; i++) {
                var shelf = list[i];
                result.push({
                    categoryId: shelf.categoryId,
                    id: shelf.id,
                    items: shelf.items,
                    label: shelf.label,
                    providerId: folder.id,
                    providerLabel: folder.label,
                });
            }
        });
        return result;
    }
    function resolve(providerId: string, itemId: string, kind?: string): any {
        var key = (kind === "media" ? "media" : "live") + ":" + String(itemId);
        var stored = activePages[providerId];
        return stored && stored[key] ? stored[key] : null;
    }
    function play(providerId: string, itemId: string, kind?: string): boolean {
        var item = resolve(providerId, itemId, kind);
        if (!item || typeof options.play !== "function") return false;
        return options.play(item) !== false;
    }
    function moveProvider(id: string, toIndex: number): boolean {
        var from = -1;
        for (var i = 0; i < folders.length; i++)
            if (folders[i].id === id) from = i;
        if (from < 0 || !isFinite(toIndex)) return false;
        var target = Math.max(0, Math.min(folders.length - 1, toIndex | 0));
        if (target === from) return true;
        var moved = folders.splice(from, 1)[0];
        folders.splice(target, 0, moved);
        changed();
        return true;
    }
    function updateFolder(id: string, change: any): boolean {
        var folder = folderById(id);
        if (!folder) return false;
        if (change && typeof change.enabled === "boolean")
            folder.enabled = change.enabled;
        if (change && typeof change.visible === "boolean")
            folder.visible = change.visible;
        if (!folder.enabled || !folder.visible) cancel(id);
        changed();
        return true;
    }
    return {
        active: active,
        cancel: cancel,
        cancelPending: cancelPending,
        dispose: function () {
            cancelPending();
            disposed = true;
        },
        folders: function () {
            return folders.slice();
        },
        loadProvider: loadProvider,
        loadVisible: loadVisible,
        moveProvider: moveProvider,
        play: play,
        resolve: resolve,
        setEnabled: function (id: string, enabled: boolean) {
            return updateFolder(id, { enabled: enabled });
        },
        setVisible: function (id: string, visible: boolean) {
            return updateFolder(id, { visible: visible });
        },
        shelves: shelves,
        status: function (id: string) {
            var status = statusOf(id);
            return {
                itemCount: status.itemCount,
                message: status.message,
                providerId: status.providerId,
                revision: status.revision,
                shelfCount: status.shelfCount,
                state: status.state,
            };
        },
    };
}
/** Pure Up/Down/Left/Right navigation over provider folders and their category shelves. */
function createModernProviderNavigation(catalog: any) {
    var row = 0,
        positions: any = Object.create(null),
        providerFocus = 0;
    function rows(): any[] {
        var list: any[] = [
            {
                id: "providers",
                kind: "providers",
                members: catalog.active(),
            },
        ];
        catalog.shelves().forEach(function (shelf: any) {
            list.push({
                categoryId: shelf.categoryId,
                id: shelf.id,
                kind: "shelf",
                members: shelf.items,
                providerId: shelf.providerId,
            });
        });
        return list;
    }
    function clamp(rowIndex: number, rowsList: any[]): number {
        return Math.max(0, Math.min(rowsList.length - 1, rowIndex));
    }
    function moveVertical(delta: number): boolean {
        var list = rows();
        var current = list[row];
        var next = clamp(row + delta, list);
        // Down from the provider folders enters that provider's first shelf.
        // Up from a shelf returns to the folders with that provider focused.
        if (current && current.kind === "providers" && next > row) {
            var focused = current.members[providerFocus];
            var target = -1;
            if (focused) {
                for (var i = row + 1; i < list.length; i++) {
                    if (list[i].providerId === focused.id) {
                        target = i;
                        break;
                    }
                }
            }
            if (target < 0) target = next;
            next = target;
        } else if (
            current &&
            current.kind === "shelf" &&
            next === 0 &&
            list[0]
        ) {
            var folders = list[0].members;
            for (var f = 0; f < folders.length; f++) {
                if (folders[f].id === current.providerId) {
                    providerFocus = f;
                    break;
                }
            }
        }
        if (next === row) return false;
        row = next;
        var activeRow = list[row];
        if (activeRow.kind === "providers")
            providerFocus = Math.max(
                0,
                Math.min(activeRow.members.length - 1, providerFocus)
            );
        return true;
    }
    function moveHorizontal(delta: number): boolean {
        var list = rows(),
            current = list[row];
        if (!current || !current.members.length) return false;
        if (current.kind === "providers") {
            var nextProvider = Math.max(
                0,
                Math.min(current.members.length - 1, providerFocus + delta)
            );
            if (nextProvider === providerFocus) return false;
            providerFocus = nextProvider;
            return true;
        }
        var position = positions[current.id] || 0;
        var next = Math.max(
            0,
            Math.min(current.members.length - 1, position + delta)
        );
        if (next !== position) positions[current.id] = next;
        return next !== position;
    }
    function current(): any {
        var list = rows(),
            active = list[row];
        if (!active) return null;
        if (active.kind === "providers") {
            var folder = active.members[providerFocus] || null;
            return folder
                ? {
                      folder: folder,
                      index: providerFocus,
                      kind: "providers",
                      providerId: folder.id,
                  }
                : null;
        }
        var index = Math.min(
            Math.max(0, positions[active.id] || 0),
            Math.max(0, active.members.length - 1)
        );
        return {
            categoryId: active.categoryId,
            index: index,
            item: active.members[index] || null,
            kind: "shelf",
            providerId: active.providerId,
        };
    }
    function focusProvider(providerId: string): boolean {
        var list = rows();
        for (var i = 0; i < list[0].members.length; i++) {
            if (list[0].members[i].id === providerId) {
                row = 0;
                providerFocus = i;
                return true;
            }
        }
        return false;
    }
    function activate(): any {
        var selected = current();
        if (!selected) return null;
        if (selected.kind === "providers") return selected;
        if (!selected.item) return null;
        var item = selected.item;
        return catalog.play(item.providerId, item.itemId, item.kind)
            ? item
            : null;
    }
    return {
        activate: activate,
        current: current,
        focusProvider: focusProvider,
        moveHorizontal: moveHorizontal,
        moveVertical: moveVertical,
        reset: function () {
            row = 0;
            positions = Object.create(null);
            providerFocus = 0;
        },
    };
}
/** Activate a canonical item from any provider without a manual Folders step.
 * Provider switching still goes through the host's policy-checked selection
 * route; playback then runs through the canonical channel list. */
function createModernProviderPlay(host: any, ports: any) {
    ports = ports || {};
    var pending: any = null;
    function allowed(): boolean {
        return !!(
            host &&
            !host.__ottStandby?.blocked?.() &&
            !host.__ottKiosk?.enabled?.() &&
            !host.__ottKiosk?.locked?.()
        );
    }
    function providers(): any[] {
        try {
            var list =
                typeof ports.providerIds === "function"
                    ? ports.providerIds()
                    : host.providerIds;
            return Array.isArray(list) ? list : [];
        } catch (_) {
            return [];
        }
    }
    function providerAllowed(id: string): boolean {
        if (typeof ports.isProviderAllowed === "function") {
            try {
                if (ports.isProviderAllowed(id) !== true) return false;
            } catch (_) {
                return false;
            }
        }
        return providers().indexOf(id) >= 0;
    }
    function canonical(item: any): any {
        if (!item || typeof item !== "object") return null;
        var providerId = item.providerId;
        if (!modernProviderValidId(providerId)) return null;
        var itemId = item.itemId == null ? "" : String(item.itemId);
        if (!itemId || itemId.length > 256) return null;
        return {
            itemId: itemId,
            kind: item.kind === "media" ? "media" : "live",
            providerId: providerId,
        };
    }
    function clear(): void {
        if (pending && pending.timer != null) {
            try {
                if (typeof host.clearTimeout === "function")
                    host.clearTimeout(pending.timer);
            } catch (_) {}
        }
        if (pending) pending.cancelled = true;
        pending = null;
    }
    function locate(target: any): any {
        var channels = host.channels || {},
            keys = Object.keys(channels),
            found: any = null;
        for (var i = 0; i < keys.length; i++) {
            var key = keys[i],
                channel = channels[key];
            if (!channel) continue;
            if (
                String(channel.itemId) !== target.itemId &&
                String(key) !== target.itemId
            )
                continue;
            var media = !!channel.__ottMediaItem;
            var entry = { channel: channel, key: key };
            if ((target.kind === "media") === media) {
                found = entry;
                break;
            }
            if (!found) found = entry;
        }
        if (!found) return null;
        var cats = host.cats || {},
            order = Array.isArray(host.catsArray) ? host.catsArray : [];
        for (var c = 0; c < order.length; c++) {
            var list = cats[order[c]];
            if (!Array.isArray(list)) continue;
            for (var p = 0; p < list.length; p++) {
                if (String(list[p]) === String(found.key))
                    return {
                        category: c,
                        channel: found.channel,
                        index: p,
                        key: found.key,
                    };
            }
        }
        return null;
    }
    function playLocated(target: any, guard: () => boolean): boolean {
        var found = locate(target);
        if (!found || !allowed() || !guard()) return false;
        var playChannel =
            typeof ports.playChannel === "function"
                ? ports.playChannel
                : host.playChannel;
        var channelsList =
            typeof ports.channelsList === "function"
                ? ports.channelsList
                : host.channelsList;
        var accepted: any = false;
        try {
            accepted = playChannel(found.category, found.index, true, guard);
        } catch (_) {
            accepted = false;
        }
        if (accepted === false) {
            // A media folder or otherwise non-playable entry opens the
            // provider's own list at the item instead of pretending to play.
            if (!allowed() || !guard()) return false;
            var now = locate(target);
            if (
                !now ||
                now.key !== found.key ||
                now.category !== found.category ||
                now.index !== found.index
            )
                return false;
            try {
                if (typeof channelsList === "function")
                    channelsList(found.category, found.index);
                return true;
            } catch (_) {
                return false;
            }
        }
        return accepted !== false;
    }
    function settle(ok: boolean): void {
        if (typeof ports.onSettled === "function") {
            try {
                ports.onSettled(ok === true);
            } catch (_) {}
        }
    }
    function schedule(
        target: any,
        expectedLoad: any,
        deadline: number,
        guard: () => boolean
    ): void {
        if (!pending || pending.cancelled) return;
        if (Date.now() > deadline) {
            clear();
            settle(false);
            return;
        }
        if (typeof host.setTimeout !== "function") {
            clear();
            settle(false);
            return;
        }
        pending.timer = host.setTimeout(function () {
            step(target, expectedLoad, deadline, guard);
        }, 40);
    }
    function step(
        target: any,
        expectedLoad: any,
        deadline: number,
        guard: () => boolean
    ): void {
        if (!pending || pending.cancelled) return;
        pending.timer = null;
        if (!allowed() || !providerAllowed(target.providerId) || !guard()) {
            clear();
            settle(false);
            return;
        }
        var active = host.__ottActiveProviderDriver;
        if (!active) {
            schedule(target, expectedLoad, deadline, guard);
            return;
        }
        if (active.id !== target.providerId) {
            // A newer provider selection superseded this handoff.
            if (expectedLoad && host.__ottCommandChannelLoad !== expectedLoad) {
                clear();
                settle(false);
                return;
            }
            schedule(target, expectedLoad, deadline, guard);
            return;
        }
        if (expectedLoad && host.__ottCommandChannelLoad !== expectedLoad) {
            if (!pending.initializing || host.commandChannelsReady !== false) {
                clear();
                settle(false);
                return;
            }
            pending.initializing = false;
            expectedLoad = host.__ottCommandChannelLoad;
        }
        if (host.commandChannelsReady !== true) {
            schedule(target, expectedLoad, deadline, guard);
            return;
        }
        var ok = locate(target) ? playLocated(target, guard) : false;
        clear();
        settle(ok);
    }
    function play(item: any): boolean {
        clear();
        if (!allowed()) return false;
        var target = canonical(item);
        if (!target || !providerAllowed(target.providerId)) return false;
        var guard = function (): boolean {
            return allowed() && providerAllowed(target.providerId);
        };
        var active = host.__ottActiveProviderDriver;
        if (active && active.id === target.providerId) {
            if (locate(target)) return playLocated(target, guard);
            if (host.commandChannelsReady === true || !host.setTimeout)
                return false;
            pending = { cancelled: false, initializing: false, timer: null };
            schedule(
                target,
                host.__ottCommandChannelLoad,
                Date.now() + 15000,
                guard
            );
            return true;
        }
        if (typeof ports.selectProviderByIndex !== "function") return false;
        var index = providers().indexOf(target.providerId);
        if (index < 0) return false;
        var pin = !!host.__ottParental?.needs?.("providers");
        var before = host.__ottCommandChannelLoad;
        var switched = false;
        try {
            switched = ports.selectProviderByIndex(index) === true;
        } catch (_) {
            return false;
        }
        if (!switched && !pin) return false;
        var expectedLoad: any = null;
        if (switched) {
            expectedLoad = host.__ottCommandChannelLoad;
            if (
                expectedLoad === before &&
                (!host.__ottActiveProviderDriver ||
                    host.__ottActiveProviderDriver.id !== target.providerId) &&
                typeof ports.loadProv === "function"
            ) {
                // The stored provider id already matched this folder, so the
                // selection route returned without starting a load.
                try {
                    ports.loadProv(target.providerId);
                } catch (_) {
                    return false;
                }
                expectedLoad = host.__ottCommandChannelLoad;
            }
        }
        pending = {
            cancelled: false,
            initializing:
                switched &&
                (!host.__ottActiveProviderDriver ||
                    host.__ottActiveProviderDriver.id !== target.providerId),
            timer: null,
        };
        schedule(
            target,
            expectedLoad,
            Date.now() + (pin ? 30000 : 15000),
            guard
        );
        return true;
    }
    return play;
}
if (typeof window !== "undefined") {
    (window as any).__ottModernProviders = {
        active: activeModernProviderFolders,
        create: createModernProviderCatalog,
        createNavigation: createModernProviderNavigation,
        createPlay: createModernProviderPlay,
        discover: discoverModernProviderFolders,
        normalize: normalizeModernProviderFolders,
        order: orderModernProviderFolders,
        pageFromCatalog: modernProviderPageFromCatalog,
        stateLabel: modernProviderStateLabel,
    };
}
