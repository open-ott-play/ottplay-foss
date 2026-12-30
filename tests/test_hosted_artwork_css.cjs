const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const { JSDOM } = require("jsdom");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "src/utils/helpers.ts"), "utf8");
const ast = ts.createSourceFile(
    "helpers.ts",
    source,
    ts.ScriptTarget.Latest,
    true
);
function declaration(name) {
    const node = ast.statements.find(
        (item) => ts.isFunctionDeclaration(item) && item.name?.text === name
    );
    assert(node, name);
    return node.getText(ast).replace(/^export\s+/, "");
}
const compiled = ts.transpileModule(
    declaration("metadataImageUrl") + "\n" + declaration("metadataCssUrl"),
    { compilerOptions: { target: ts.ScriptTarget.ES5 } }
).outputText;
function fixture(hosted) {
    const dom = new JSDOM("<main></main>", {
        runScripts: "outside-only",
        url: "https://player.ottplay.here.now/",
    });
    const w = dom.window;
    if (hosted !== undefined) w.__OTTPLAY_HOSTED__ = hosted;
    w.eval(compiled);
    return {
        close() {
            dom.window.close();
        },
        css: (value) => w.metadataCssUrl(value),
        image: (value) => w.metadataImageUrl(value),
    };
}
const profile = {
    version: 1,
    artwork: {
        routes: [
            {
                upstream: "http://hls-proxy.2560801.xyz:9999/logos/",
                path: "/vportal/artwork/hls-proxy-2560801/logos/",
            },
        ],
    },
};

test("classic CSS artwork maps only the hosted fixed HTTP image directory", () => {
    const f = fixture(profile);
    try {
        assert.equal(
            f.css("http://hls-proxy.2560801.xyz:9999/logos/rentv-hd.png"),
            "/vportal/artwork/hls-proxy-2560801/logos/rentv-hd.png"
        );
        assert.equal(
            f.css("http://hls-proxy.2560801.xyz:9999/logos/rentv.PNG"),
            "/vportal/artwork/hls-proxy-2560801/logos/rentv.PNG"
        );
        for (const url of [
            "http://attacker.example/logos/rentv-hd.png",
            "http://hls-proxy.2560801.xyz:9999/other/rentv-hd.png",
            "http://hls-proxy.2560801.xyz:9999/logos/rentv-hd.png?x=1",
            "http://hls-proxy.2560801.xyz:9999/logos/rentv-hd.png#x",
            "http://hls-proxy.2560801.xyz:9999/logos/sub/rentv-hd.png",
            "http://hls-proxy.2560801.xyz:9999/logos/%2e%2e/rentv-hd.png",
            "http://hls-proxy.2560801.xyz:9999/logos/rentv-hd.svg",
        ])
            assert.equal(f.css(url), url, url);
        assert.equal(
            f.css("https://hls-proxy.2560801.xyz:9999/logos/rentv-hd.png"),
            "https://hls-proxy.2560801.xyz:9999/logos/rentv-hd.png"
        );
        assert.equal(
            f.css("data:image/png;base64,AAAA"),
            "data:image/png;base64,AAAA"
        );
        assert.equal(f.css("images/logo.png"), "images/logo.png");
    } finally {
        f.close();
    }
});

test("classic CSS artwork rejects ambiguous or unreviewed hosted routes", () => {
    for (const hosted of [
        { ...profile, version: 2 },
        { ...profile, version: "1" },
        { ...profile, artwork: { routes: [] } },
        {
            ...profile,
            artwork: {
                routes: [
                    { ...profile.artwork.routes[0] },
                    { ...profile.artwork.routes[0] },
                ],
            },
        },
        {
            ...profile,
            artwork: {
                routes: [
                    {
                        upstream:
                            "http://user:secret@hls-proxy.2560801.xyz:9999/logos/",
                        path: "/vportal/artwork/hls-proxy-2560801/logos/",
                    },
                ],
            },
        },
        {
            ...profile,
            artwork: {
                routes: [
                    {
                        upstream:
                            "http://hls-proxy.2560801.xyz:9999/logos/?x=1",
                        path: "/vportal/artwork/hls-proxy-2560801/logos/",
                    },
                ],
            },
        },
        {
            ...profile,
            artwork: {
                routes: [
                    {
                        upstream: "http://hls-proxy.2560801.xyz:9999/logos/",
                        path: "/vportal/artwork/hls-proxy-2560801/",
                    },
                ],
            },
        },
        {
            ...profile,
            artwork: {
                routes: [
                    {
                        upstream: "http://hls-proxy.2560801.xyz:9999/logos/",
                        path: "/vportal/artwork/hls-proxy-2560801/logos/../x/",
                    },
                ],
            },
        },
    ]) {
        const f = fixture(hosted);
        try {
            const url = "http://hls-proxy.2560801.xyz:9999/logos/rentv-hd.png";
            assert.equal(f.css(url), url, JSON.stringify(hosted));
        } finally {
            f.close();
        }
    }
});

test("classic CSS URL escaping is unchanged without a hosted profile", () => {
    const f = fixture(undefined);
    try {
        assert.equal(
            f.css("https://images.example/a'b.png"),
            "https://images.example/a%27b.png"
        );
        assert.equal(
            f.image("http://images.example/a.png"),
            "http://images.example/a.png"
        );
        assert.equal(
            f.css("http://hls-proxy.2560801.125.xyz:9999/logos/rentv-hd.png"),
            "http://hls-proxy.2560801.125.xyz:9999/logos/rentv-hd.png"
        );
    } finally {
        f.close();
    }
});
