const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const ts = require("typescript");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "..");
function plain(value) {
    return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}
function same(actual, expected) {
    assert.deepEqual(plain(actual), plain(expected));
}
function compile(file) {
    return ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES5,
        },
    }).outputText;
}
function fixture(host = {}) {
    const dom = new JSDOM("<main></main>", {
        runScripts: "outside-only",
        url: "https://example.invalid/",
    });
    const w = dom.window;
    Object.assign(w, host);
    w.eval(compile("src/ui/modern-providers.ts"));
    return { dom, w, api: w.__ottModernProviders };
}
function catalogResult(shelves) {
    const channels = {};
    const ids = [];
    const groups = {};
    const groupOrder = [];
    shelves.forEach((shelf) => {
        groupOrder.push(shelf.label);
        groups[shelf.label] = [];
        shelf.items.forEach((item) => {
            const id = String(item.id);
            ids.push(id);
            groups[shelf.label].push(id);
            const channel = {
                channel_name: item.title || item.id,
                ...(item.media
                    ? {
                          __ottMediaItem: { name: item.title || item.id },
                          __ottMediaCollection: shelf.label,
                      }
                    : {
                          category: { name: shelf.label },
                          logo: item.logo || "",
                          url: item.url || "",
                      }),
            };
            if (item.category === false) delete channel.category;
            channels[id] = channel;
        });
    });
    return {
        catalog: { channels, groupOrder, groups, ids },
    };
}

test("provider folders normalize, preserve order and filter disabled/hidden entries", () => {
    const f = fixture();
    try {
        const { api } = f;
        const normalized = api.normalize([
            { id: "plex", label: "  Plex  ", kind: "plex" },
            { id: "plex", label: "duplicate" },
            { id: "", label: "invalid" },
            { id: "m3u", label: "M3U", enabled: false },
            { id: "vportal", label: "", visible: false },
            { id: "xtream", label: "Xtream", kind: "xtream" },
        ]);
        same(
            normalized.map((folder) => folder.id),
            ["plex", "m3u", "vportal", "xtream"]
        );
        assert.equal(normalized[0].label, "Plex");
        assert.equal(normalized[1].enabled, false);
        assert.equal(normalized[2].visible, false);
        same(
            api.active(normalized).map((folder) => folder.id),
            ["plex", "xtream"]
        );
        same(
            api
                .order(
                    [
                        { id: "a", label: "A" },
                        { id: "b", label: "B" },
                        { id: "c", label: "C" },
                    ],
                    ["c", "missing", "a", "c"]
                )
                .map((folder) => folder.id),
            ["c", "a", "b"]
        );
        assert.equal(api.stateLabel("loading", 0), "Loading…");
        assert.equal(api.stateLabel("ready", 12), "12");
        assert.equal(api.stateLabel("ready", 0), "Ready");
        assert.equal(api.stateLabel("auth_required", 0), "Sign in required");
        assert.equal(api.stateLabel("offline", 0), "Offline");
        assert.equal(api.stateLabel("error", 0), "Unavailable");
        assert.equal(api.stateLabel("empty", 0), "Empty");
        assert.equal(api.stateLabel("idle", 0), "Ready to load");
    } finally {
        f.dom.window.close();
    }
});

test("provider discovery uses supplied folders or configured and recent profile keys", () => {
    const stored = new Map([
        ["m3um3uArr", "[]"],
        ["ottplayprov", "demo"],
        ["ottplayprovs", '["stalker"]'],
        ["offlineProfiles", "[]"],
    ]);
    const f = fixture({
        __ottProviderDriverProfiles: [
            { id: "plex", kind: "plex", title: "Plex" },
            { id: "m3u", kind: "m3u", title: "M3U playlist" },
            { id: "offline", kind: "offline", title: "Local videos" },
            { id: "stalker", kind: "stalker", title: "Stalker portal" },
            { id: "demo", kind: "demo", title: "Demo" },
        ],
        providerIds: ["plex", "m3u", "offline", "stalker", "demo"],
        stbGetItem: (key) => stored.get(key) ?? null,
    });
    try {
        const { api, w } = f;
        same(
            api.discover(w).map((folder) => folder.id),
            ["m3u", "offline", "stalker", "demo"]
        );
        assert.equal(
            api.discover(w).find((folder) => folder.id === "offline").label,
            "Local videos"
        );
        w.__ottModernProviderFolders = () => [
            { id: "plex", label: "Plex" },
            { id: "offline", label: "Local" },
        ];
        w.__ottModernProviderOrder = ["offline"];
        same(
            api.discover(w).map((folder) => folder.id),
            ["offline", "plex"]
        );
        w.__ottModernProviderFolders = [
            { id: "m3u", label: "M3U", enabled: false },
        ];
        same(
            api.discover(w).map((folder) => folder.id),
            ["m3u"]
        );
        assert.equal(api.active(api.discover(w)).length, 0);
    } finally {
        f.dom.window.close();
    }
});

test("provider catalogue pages keep live and media items with canonical identity", () => {
    const f = fixture();
    try {
        const page = f.api.pageFromCatalog({
            channels: {
                c1: {
                    category: { name: "News" },
                    channel_name: "One",
                    logo: "https://example.invalid/one.png",
                    url: "https://example.invalid/one.m3u8",
                },
                c2: { channel_name: "Two" },
                m1: {
                    __ottMediaItem: { name: "Film" },
                    __ottMediaCollection: "Films",
                    channel_name: "Film",
                    icon: "https://example.invalid/film.png",
                },
            },
            groupOrder: ["News", "Films"],
            groups: { News: ["c1"], Films: ["m1"] },
            ids: ["c1", "c2", "m1"],
        }).shelves;
        same(
            page.map((shelf) => shelf.categoryId),
            ["News", "Films", "All"]
        );
        assert.equal(page[0].items[0].kind, "live");
        assert.equal(
            page[0].items[0].locator,
            "https://example.invalid/one.m3u8"
        );
        assert.equal(page[1].items[0].kind, "media");
        assert.equal(page[1].items[0].logo, "https://example.invalid/film.png");
        assert.equal(page[2].items[0].title, "Two");
        same(f.api.pageFromCatalog(null), { shelves: [] });
    } finally {
        f.dom.window.close();
    }
});

test("bounded lazy loading prioritises visible folders and exposes canonical items", () => {
    const calls = [];
    const cancels = [];
    const play = [];
    const changes = [];
    const callbacks = {};
    let dom;
    const host = {
        __ottModernProviderFolders: [
            { id: "a", label: "Alpha" },
            { id: "b", label: "Beta" },
            { id: "c", label: "Gamma" },
        ],
        __ottProviderDrivers: {
            previewCatalog(_host, id, done) {
                calls.push(id);
                callbacks[id] = done;
                return () => cancels.push(id);
            },
        },
    };
    const f = fixture(host);
    dom = f.dom;
    try {
        const catalog = f.api.create(f.w, {
            maxConcurrent: 2,
            maxItemsPerShelf: 2,
            onChange: () => changes.push("change"),
            play: (item) => play.push(item),
        });
        same(
            catalog.active().map((folder) => folder.id),
            ["a", "b", "c"]
        );
        same(catalog.loadVisible(), ["a", "b", "c"]);
        same(calls, ["a", "b"]);
        assert.equal(catalog.status("a").state, "loading");
        assert.equal(catalog.status("c").state, "idle");

        callbacks.a(
            catalogResult([
                {
                    providerId: "a",
                    label: "News",
                    items: [{ id: "x", title: "X" }, { id: "y" }, { id: "z" }],
                },
                {
                    providerId: "a",
                    label: "Films",
                    items: [{ id: "m", title: "Movie", media: true }],
                },
            ])
        );
        assert.equal(catalog.status("a").state, "ready");
        assert.equal(catalog.status("a").itemCount, 3);
        assert.equal(catalog.status("a").shelfCount, 2);
        assert.equal(catalog.status("a").message, "");
        same(calls, ["a", "b", "c"]);
        assert.ok(changes.length > 0);
        assert.equal(catalog.resolve("a", "x", "live").providerId, "a");
        assert.equal(catalog.resolve("a", "m", "media").kind, "media");
        assert.equal(catalog.resolve("a", "missing", "live"), null);
        assert.equal(catalog.resolve("b", "x", "live"), null);
        assert.equal(catalog.play("a", "m", "media"), true);
        assert.equal(play.length, 1);
        same(play[0], {
            categoryId: "Films",
            itemId: "m",
            kind: "media",
            logo: "",
            locator: "",
            providerId: "a",
            title: "Movie",
        });
        assert.equal(catalog.play("a", "missing", "live"), false);
        const shelves = catalog.shelves();
        same(
            shelves.map((shelf) => shelf.id),
            ["a/News", "a/Films"]
        );
        assert.equal(shelves[0].providerLabel, "Alpha");
        assert.equal(shelves[0].items.length, 2);
        assert.equal(shelves[1].items[0].providerId, "a");

        callbacks.b(
            catalogResult([{ providerId: "b", label: "Beta", items: [] }])
        );
        assert.equal(catalog.status("b").state, "empty");
        callbacks.c(
            catalogResult([
                { providerId: "c", label: "Gamma", items: [{ id: "g" }] },
            ])
        );
        assert.equal(catalog.status("c").state, "ready");
        assert.equal(catalog.play("c", "g", "live"), true);
        assert.equal(play[1].providerId, "c");
        assert.equal(catalog.loadProvider("a"), false);
        assert.equal(catalog.loadProvider("c"), false);
    } finally {
        dom.window.close();
    }
});

test("provider states map shared errors and cancelled loads ignore late results", () => {
    const callbacks = {};
    const cancels = [];
    const f = fixture({
        __ottModernProviderFolders: [
            { id: "a", label: "A" },
            { id: "b", label: "B" },
            { id: "c", label: "C" },
            { id: "d", label: "D" },
            { id: "e", label: "E" },
        ],
        __ottProviderDrivers: {
            previewCatalog(_host, id, done) {
                callbacks[id] = done;
                return () => cancels.push(id);
            },
        },
    });
    try {
        const catalog = f.api.create(f.w, {
            maxConcurrent: 4,
            onChange: () => {},
        });
        catalog.loadVisible();
        callbacks.a({ error: "credentials required" });
        callbacks.b({ error: "offline network" });
        callbacks.c({ error: "empty catalog" });
        callbacks.d({ error: "boom" });
        assert.equal(catalog.status("a").state, "auth_required");
        assert.equal(catalog.status("b").state, "offline");
        assert.equal(catalog.status("c").state, "empty");
        assert.equal(catalog.status("d").state, "error");
        assert.equal(catalog.status("d").message, "boom");
        catalog.loadProvider("e");
        assert.equal(catalog.status("e").state, "loading");
        catalog.cancelPending();
        assert.equal(catalog.status("e").state, "idle");
        same(cancels, ["e"]);
        callbacks.e(
            catalogResult([
                { providerId: "e", label: "Late", items: [{ id: "late" }] },
            ])
        );
        assert.equal(catalog.status("e").state, "idle");
        assert.equal(catalog.status("e").itemCount, 0);
        assert.equal(catalog.shelves().length, 0);
        catalog.setVisible("a", false);
        same(
            catalog.active().map((folder) => folder.id),
            ["b", "c", "d", "e"]
        );
        catalog.setVisible("a", true);
        assert.equal(
            catalog.folders().some((folder) => folder.id === "a"),
            true
        );
        assert.equal(catalog.moveProvider("e", 0), true);
        assert.equal(catalog.folders()[0].id, "e");
        catalog.dispose();
        assert.equal(catalog.loadProvider("b", true), false);
    } finally {
        f.dom.window.close();
    }
});

test("synchronous empty provider page finishes as empty despite a late cancel handle", () => {
    let cancelCalls = 0;
    const f = fixture({
        __ottModernProviderFolders: [{ id: "a", label: "A" }],
    });
    try {
        const catalog = f.api.create(f.w, {
            load(_id, done) {
                done({ page: { shelves: [] } });
                return () => cancelCalls++;
            },
            onChange: () => {},
        });
        catalog.loadVisible();
        assert.equal(catalog.status("a").state, "empty");
        assert.equal(cancelCalls, 1);
    } finally {
        f.dom.window.close();
    }
});

test("provider navigation moves between folders, shelves and items and activates canonical owners", () => {
    const played = [];
    const f = fixture({
        __ottModernProviderFolders: [
            { id: "a", label: "Alpha" },
            { id: "b", label: "Beta" },
        ],
    });
    try {
        const catalog = f.api.create(f.w, {
            load(id, done) {
                function page(shelves) {
                    return {
                        page: f.api.pageFromCatalog(
                            catalogResult(shelves).catalog
                        ),
                    };
                }
                if (id === "a") {
                    done(
                        page([
                            {
                                providerId: "a",
                                label: "Alpha News",
                                items: [{ id: "a1" }, { id: "a2" }],
                            },
                        ])
                    );
                } else {
                    done(
                        page([
                            {
                                providerId: "b",
                                label: "Beta Films",
                                items: [{ id: "b1", media: true }],
                            },
                        ])
                    );
                }
            },
            onChange: () => {},
            play: (item) => played.push(item),
        });
        catalog.loadVisible();
        const nav = f.api.createNavigation(catalog);
        same(nav.current(), {
            folder: catalog.active()[0],
            index: 0,
            kind: "providers",
            providerId: "a",
        });
        assert.equal(nav.moveHorizontal(1), true);
        assert.equal(nav.current().providerId, "b");
        assert.equal(nav.moveHorizontal(1), false);
        // Down enters the focused provider's first shelf, not another provider.
        assert.equal(nav.moveVertical(1), true);
        assert.equal(nav.current().kind, "shelf");
        assert.equal(nav.current().providerId, "b");
        assert.equal(nav.current().categoryId, "Beta Films");
        assert.equal(nav.moveHorizontal(1), false);
        same(nav.activate(), catalog.resolve("b", "b1", "media"));
        assert.equal(played.length, 1);
        assert.equal(played[0].providerId, "b");
        assert.equal(nav.moveVertical(1), false);
        // Moving up walks the earlier shelf before reaching provider folders.
        assert.equal(nav.moveVertical(-1), true);
        assert.equal(nav.current().kind, "shelf");
        assert.equal(nav.current().providerId, "a");
        assert.equal(nav.moveVertical(-1), true);
        assert.equal(nav.current().kind, "providers");
        assert.equal(nav.current().providerId, "a");
        assert.equal(nav.focusProvider("a"), true);
        assert.equal(nav.moveVertical(1), true);
        assert.equal(nav.current().providerId, "a");
        assert.equal(nav.current().categoryId, "Alpha News");
        assert.equal(nav.moveHorizontal(1), true);
        assert.equal(nav.current().index, 1);
        same(nav.activate(), catalog.resolve("a", "a2", "live"));
        assert.equal(played.length, 2);
        assert.equal(played[1].providerId, "a");
        assert.equal(played[1].itemId, "a2");
        // Returning to the shelf restores its last position.
        assert.equal(nav.moveVertical(1), true);
        assert.equal(nav.current().providerId, "b");
        assert.equal(nav.moveVertical(-1), true);
        assert.equal(nav.current().index, 1);
        // Up from the first shelf returns to the provider folders.
        assert.equal(nav.moveVertical(-1), true);
        assert.equal(nav.current().kind, "providers");
        assert.equal(nav.current().providerId, "a");
        assert.equal(nav.activate().providerId, "a");
        nav.reset();
        assert.equal(nav.current().providerId, "a");
        assert.equal(nav.moveHorizontal(1), true);
        assert.equal(nav.current().providerId, "b");
    } finally {
        f.dom.window.close();
    }
});
