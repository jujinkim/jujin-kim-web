import { bitmap, oval, rect } from './console-art.js?v=20261213.1';

const TAU = Math.PI * 2;
const riverX = y => 113 + 9 * Math.sin((y - 154) / 35);
const water = '#39c6ce';
const ink = '#373051';

// A stack consists of horizontal bitmap slices, bottom first. Rotate the
// footprints with the ground, then offset each slice vertically in screen space.
function volume(ctx, view, slices) {
    ctx.save();
    ctx.scale(1, view.tilt);
    ctx.rotate(view.angle);
    for (const layer of slices) {
        ctx.drawImage(layer, -layer.width / 2, -layer.height / 2);
        ctx.translate(-view.s / view.tilt, -view.c / view.tilt);
    }
    ctx.restore();
}

function house(mill) {
    const height = mill ? 21 : 19;
    const width = mill ? 26 : 42;
    const layers = Array.from({length: height + 16}, (_, z) => bitmap(width + 8, 34, ctx => {
        const roof = z - height;
        const left = roof >= 0 ? (mill ? roof : 0) : 4;
        const top = roof >= 0 ? roof : 5;
        const w = width + 8 - left * 2, d = 34 - top * 2;
        const color = roof >= 0 ? ['#ad3f35', '#de5131', '#ff7536', '#ff9651'][roof % 4] :
            z < 3 ? '#816057' : z === height - 2 ? '#8c5045' : '#ffdf94';
        rect(ctx, roof <= 0 ? ink : '#a93b35', left, top, w, d);
        rect(ctx, color, left + 1, top + 1, w - 2, d - 1);
        if (roof >= 0) {
            if (roof === 0) rect(ctx, '#693041', left + 1, top + 1, w - 2, d - 1);
            for (let x = left + 4 + (roof & 4); x < left + w - 1; x += 8) {
                rect(ctx, '#ffb34f', x, top + d - 2, 1, 2);
            }
            return;
        }
        for (const x of [left + 2, left + w - 5]) rect(ctx, '#92473c', x, top + d - 3, 3, 3);
        const center = width / 2 + 4;
        if (z < 13) {
            rect(ctx, ink, center - 5, 24, 10, 5);
            if (z < 11) rect(ctx, '#9a5036', center - 3, 25, 6, 4);
            if (z === 5) rect(ctx, '#ffdf51', center + 1, 27, 2, 2);
        }
        if (!mill && z >= 5 && z < 14) {
            for (const x of [center - 14, center + 14]) {
                rect(ctx, ink, x - 4, 23, 8, 6);
                if (z > 5 && z < 13 && z !== 9)
                    for (const dx of [-3, 0]) rect(ctx, '#61c9e1', x + dx, 26, 2, 3);
            }
        }
    }));
    return (ctx, view, t) => {
        volume(ctx, view, layers);
        if (!mill) return;
        ctx.translate(Math.round(-17 * view.s), Math.round(17 * view.c * view.tilt) - 24);
        const theta = t * TAU / 8;
        for (let i = 0; i < 4; i++) {
            const a = theta + i * Math.PI / 2;
            for (let j = 2; j < 21; j++) {
                const x = j * Math.cos(a), y = j * Math.sin(a);
                rect(ctx, '#6e3b38', x - 1, y - 1, 3, 3);
                if (j < 6) continue;
                for (let k = 2; k < 6; k++) {
                    rect(ctx, k === 5 || j === 6 || j === 20 ? '#af6846' : '#fff5c4',
                        x - k * Math.sin(a), y + k * Math.cos(a), 2, 2);
                }
            }
        }
        oval(ctx, ink, 0, 0, 3, 3);
        oval(ctx, '#ffa237', 0, 0, 2, 2);
        rect(ctx, '#ffec90', -1, -1, 2);
    };
}

function tree(palette, fruit, art) {
    const [deep, shade, green, sun, tip] = palette;
    const trunk = Array.from({length: 13}, (_, i) => bitmap(12, 12, ctx => {
        const r = i < 3 ? 5 - i : 3;
        oval(ctx, '#532e41', 6, 6, r, r);
        oval(ctx, '#ab5833', 5, 6, r - 2, r - 1);
    }));
    const crown = Array.from({length: 13}, (_, z) => bitmap(32, 32, ctx => {
        const r = Math.round(Math.sqrt(1 - ((z - 4) / 9) ** 2) * 12);
        const color = z < 3 ? deep : z < 6 ? shade : z < 10 ? green : sun;
        oval(ctx, color, 16, 16, r, r);
        for (let i = 0; i < 10; i++) {
            const a = TAU * i / 10;
            const x = Math.round(16 + r * Math.cos(a)), y = Math.round(16 + r * Math.sin(a));
            oval(ctx, z < 2 ? deep : i % 3 === 0 && z > 6 ? sun : color, x, y, 3, 3);
        }
    }));
    const layers = trunk.concat(crown);
    const tuft = bitmap(16, 12, ctx => {
        oval(ctx, green, 8, 7, 7, 4);
        oval(ctx, sun, 5, 6, 5, 3);
        oval(ctx, sun, 10, 6, 4, 2);
        oval(ctx, sun, 8, 4, 4, 3);
        rect(ctx, tip, 5, 3, 4, 2);
        rect(ctx, tip, 3, 5, 2);
        rect(ctx, tip, 10, 5, 2);
        rect(ctx, green, 7, 7, 2);
    });
    return (ctx, view) => {
        volume(ctx, view, layers);
        for (const [dx, dy, height] of [[-7, 5, 22], [6, 6, 21], [0, 0, 27]]) {
            const x = Math.round(dx * view.c - dy * view.s);
            const y = Math.round((dy * view.c + dx * view.s) * view.tilt) - height;
            ctx.drawImage(tuft, x - 8, y - 6);
            if (fruit && dy > 0) ctx.drawImage(art.apple, x - 4, y + 1);
        }
    };
}

function cliff() {
    const slices = Array.from({length: 23}, (_, i) => bitmap(24, 34, ctx => {
        const moss = i > 17;
        const edge = 31 - Math.floor(Math.sin(i * 0.25) * 2);
        rect(ctx, moss ? '#206258' : '#484163', 0, 1, 24, edge);
        rect(ctx, moss ? '#60ae4e' : '#90625c', 1, 1, 22, edge);
        rect(ctx, moss ? '#b6d943' : '#cc875d', 3, 1, 5, edge);
        rect(ctx, moss ? '#429051' : '#69465c', 15, 1, 2, edge);
        if (i === 22) {
            rect(ctx, '#8ec944', 0, 0, 24, edge);
            for (let j = 0; j < 15; j++) {
                rect(ctx, j % 2 ? '#cce456' : '#6eb047', j * 13 % 22, j * 11 % 30, 2, 2);
            }
        }
        // Grass hangs over the rim, with bands of exposed rock below it.
        for (const x of [2, 7, 11, 18]) {
            if (i > 11 + (x % 6) && i < 21) rect(ctx, '#428751', x, edge - 1, 3, 2);
            if ((x + i) % 9 === 0 && i < 15) rect(ctx, '#64455a', x, edge - 1, 4, 2);
        }
    }));
    return (ctx, view) => volume(ctx, view, slices);
}

function falls(ctx, view, time) {
    const tick = Math.floor(time * 24);
    for (let x = -15; x <= 15; x++) {
        const px = Math.round(x * view.c);
        const y = Math.round(x * view.s * view.tilt);
        rect(ctx, '#238cbd', px, y - 27, 2, 29);
        rect(ctx, Math.abs(x) > 12 ? '#e7fff6' : x % 5 === 0 ? '#a2fcf3' : '#61dfef', px, y - 25, 2, 24);
        const wave = (tick * 2 + Math.floor((1 + Math.sin(x * 15)) * 12)) % 24;
        rect(ctx, '#d4ffff', px, y - 26 + wave, 1, 4);
    }
    for (let x = -15; x <= 15; x += 3) {
        const y = x * view.s * view.tilt + Math.sin(time * TAU + x) * 1.6;
        oval(ctx, '#bcfcf0', x, y, 4, 3);
        oval(ctx, '#fffde6', x, y, 3, 2);
    }
}

// Seeded once. Scenery stays in world space as the camera turns.
export function landscape(road, art) {
    let seed = 63;
    const random = n => {
        seed = seed * 16807 % 2147483647;
        return Math.floor(seed * n / 2147483647);
    };
    const items = [];
    const add = (x, y, draw) => items.push({ x, y, draw });
    const plant = (x, y, image) => add(x, y, ctx => ctx.drawImage(image, -Math.floor(image.width / 2), -image.height));
    const nearTrail = (x, y, r) => road.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < r * r);
    // Rasterize the dense terrain once on the CPU. Some accelerated Canvas
    // backends drop early fills in this batch, leaving holes in the road.
    const ground = bitmap(556, 480, ctx => {
        ctx.translate(170, 150);
        rect(ctx, '#90ce4b', -170, -150, 556, 480);
        for (let i = 0; i < 550; i++) {
            oval(ctx, ['#a7da4a', '#7ac446', '#badf55'][i % 3], random(540) - 160, random(440) - 138, 6 + random(18), 4 + random(10));
        }
        for (let i = 0; i < 5600; i++) {
            const x = random(540) - 160, y = random(440) - 138;
            const col = ['#79b745', '#d5ec68', '#a6d457', '#62ae49'][i % 4];
            rect(ctx, col, x, y, 2, 2);
            rect(ctx, col, x + 3, y - 1);
        }
        for (const [color, width] of [['#5caa4f', 40], ['#bddb56', 37], ['#d6a55d', 33], ['#ffdb87', 30]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.lineJoin = 'round';
            ctx.beginPath();
            for (const p of road) ctx.lineTo(p.x, p.y);
            ctx.closePath();
            ctx.stroke();
        }
        for (const p of road) {
            const x = p.x + random(30) - 15, y = p.y + random(30) - 15;
            rect(ctx, random(2) ? '#edb467' : '#fff4ab', x, y, random(4) + 1, 2);
        }

        // A river emerging from the cliff, with foamy banks.
        for (let y = 104; y < 330; y++) {
            const x = riverX(y);
            for (const [radius, color] of [[38, '#47745b'], [36, '#cb904e'], [33, '#ffdf83'], [31, '#f2ffba'], [29, '#74e4d7'], [25, water], [18, '#29adc7']])
                rect(ctx, color, x - radius, y, 2 * radius);
        }
        rect(ctx, '#10607b', 76, 154, 80, 40);
        for (let x = 72; x < 164; x += 10) {
            rect(ctx, ink, x, 152, 10, 37);
            rect(ctx, '#807280', x, 154, 9, 34);
            for (let y = 154; y < 186; y += 8) {
                rect(ctx, '#b2a69a', x, y, 10, 8);
                rect(ctx, random(2) ? '#fce3b8' : '#ead0a2', x, y, 9, 7);
                rect(ctx, '#fff6cf', x, y, 9);
            }
        }
        for (const y of [152, 185]) {
            rect(ctx, '#51455f', 72, y, 91, 4);
            rect(ctx, '#fff0bb', 72, y, 91, 2);
            for (let x = 74; x < 164; x += 17) {
                add(x, y, c => {
                    rect(c, ink, -4, -9, 8, 11);
                    rect(c, '#a08a83', -3, -7, 6, 8);
                    rect(c, '#efd19d', -3, -7, 3, 7);
                    rect(c, '#fff4ca', -4, -9, 8, 3);
                });
            }
        }

        // Planted beds and split-rail fences.
        for (const [x, y] of [[-17, 32], [46, 30], [-90, -51], [62, -68]]) {
            rect(ctx, '#609647', x - 2, y - 2, 48, 38);
            rect(ctx, '#b05a3b', x, y, 44, 34);
            for (let j = 0; j < 3; j++) {
                rect(ctx, '#813f38', x, y + 5 + j * 11, 44, 4);
                rect(ctx, '#ef9742', x, y + 1 + j * 11, 44, 3);
                for (let i = 0; i < 4; i++) plant(x + 6 + 11 * i, y + 9 + j * 11, art.pumpkin);
            }
            for (let j = 0; j < 5; j++) {
                add(x + 11 * j, y - 3, c => {
                    if (j < 4) {
                        rect(c, '#854533', 0, -7, 12, 4);
                        rect(c, '#ffc670', 0, -7, 12, 2);
                    }
                    rect(c, '#783e37', -2, -10, 5, 11);
                    rect(c, '#f09542', -1, -10, 3, 9);
                    rect(c, '#fff196', -2, -10, 5, 2);
                });
            }
        }

        const grove = [
            tree(['#154754', '#126455', '#1c9661', '#56ba45', '#95db49'], false, art),
            tree(['#1e5556', '#19765a', '#46a742', '#90cd32', '#d5ed51'], false, art),
            tree(['#24604b', '#3b8e47', '#82b331', '#c2d62f', '#fff579'], true, art)
        ];
        for (let y = -90; y < 286; y += 27) {
            for (let x = -142; x < 336; x += 28) {
                const a = x + random(13), b = y + random(11);
                if (nearTrail(a, b, 32) || nearTrail(a, b - 23, 32) || (b > 90 && Math.abs(a - riverX(b)) < 48)) continue;
                if (a > -98 && a < 112 && b > -74 && b < 76) continue;
                if (a > -25 && a < 60 && b > 76 && b < 128) continue;
                if (a < 124 && random(4) === 0) continue;
                oval(ctx, '#4c9645', a + 4, b + 2, 15, 10);
                oval(ctx, '#307149', a + 2, b, 11, 7);
                add(a, b, grove[a < 30 && b > 70 ? 2 : random(2)]);
            }
        }
        const cottage = house(false);
        for (const [x, y, building] of [[22, -30, house(true)], [-33, -38, cottage], [14, 99, cottage]]) {
            oval(ctx, '#599447', x + 5, y + 4, 27, 15);
            add(x, y, building);
        }
        for (let i = 0; i < 1200; i++) {
            const x = random(420) - 120, y = random(310) - 76;
            if (nearTrail(x, y, 19) || (y > 92 && Math.abs(x - riverX(y)) < 41)) continue;
            if (x > -95 && x < 110 && y > -72 && y < 72 && (y < -14 || y >= 30)) continue;
            if (y > 85 && y < 125 && x > -12 && x < 174) continue;
            if (i % 3) plant(x, y, art.flower);
            else add(x, y, (c, view, t) => c.drawImage(art.grass[Math.floor(t * 4 + x) & 1], -3, -4));
        }
        const stone = cliff();
        for (const x of [65, 89, 137, 161]) add(x, 110, stone);
        add(113, 123, falls);
        for (let i = 0; i < 75; i++) {
            const y = 125 + random(139), x = Math.round(riverX(y) + random(52) - 26);
            if (y < 192 && y > 148) continue;
            add(x, y, (c, view, t) => rect(c, i % 2 ? '#95fff0' : '#effff9', Math.sin(t * TAU + i) * 2, 0, 4, 1));
        }
        for (let y = 151; y <= 179; y += 6) {
            add(38, y, c => {
                rect(c, '#624155', -4, -4, 9, 7);
                rect(c, '#cb865c', -4, -4, 8, 5);
                rect(c, '#7bb538', -4, -5, 8, 3);
                rect(c, '#c1eb45', -4, -5, 6);
            });
        }
    }, { willReadFrequently: true });
    return { ground, items };
}
