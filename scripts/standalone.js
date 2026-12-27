// Build a transferable, double-clickable copy with no network dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = process.argv[2] || 'Muta-Brawl.html';
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const mime = { '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
function uri(name) {
    const bytes = fs.readFileSync(path.join(root, name));
    return 'data:' + mime[path.extname(name)] + ';base64,' + bytes.toString('base64');
}
function script(name) {
    let source = read(name);
    if (name === 'foley.js') {
        const bank = source.match(/'(assets\/foley-[a-f0-9]+\.mp3)'/);
        if (!bank) throw Error('Missing ring effects');
        source = source.replace(bank[0], () => JSON.stringify(uri(bank[1])));
    }
    if (name === 'beasts.js') {
        const folder = 'assets/beasts/';
        const sprites = Object.fromEntries(
            fs
                .readdirSync(path.join(root, folder))
                .filter((f) => f.endsWith('.webp'))
                .map((f) => [path.basename(f, '.webp'), uri(folder + f)])
        );
        source = source.replace(
            /new URL\('assets\/beasts\/'[^;]+;/,
            () => JSON.stringify(sprites) + '[element];'
        );
        if (source.includes('document.currentScript.src')) throw Error('Atlas assets were not embedded');
    }
    return '<script>\n' + source.replaceAll('</script>', '<\\/script>') + '\n</script>';
}
const sheet = read('main.css').replace(
    /url\(['"]?(assets\/[^'")]+)['"]?\)/g,
    (_, name) => 'url(' + uri(name) + ')'
);
const licenses = ['barlow', 'anton'].map((font) => read('assets/fonts/' + font + '-LICENSE.txt')).join('\n');
const html = read('index.html')
    .replace(/<!-- Retain the site's analytics[\s\S]*?<\/script>/, '')
    .replace(
        /<link rel="stylesheet" href="(garage|guide|theater)\.css"\s*\/?>/g,
        (_, file) => '<style>\n' + read(file + '.css') + '\n</style>'
    )
    .replaceAll('assets/mark.svg', uri('assets/mark.svg'))
    .replace(
        /<link rel="stylesheet" href="main.css"\s*\/?>/,
        () => '<style>\n' + sheet + '\n</style>\n<!--\n' + licenses + '\n-->'
    )
    .replace(/<script src="([^"]+)"><\/script>/g, (_, name) => script(name));
if (html.includes('<script src=') || html.includes('<link rel="stylesheet"'))
    throw Error('Unresolved assets');
fs.writeFileSync(output, html);
console.log('Wrote ' + output + ' (' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB)');
