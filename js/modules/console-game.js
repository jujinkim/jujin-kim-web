import { bitmap, makeSprites, oval, rect } from './console-art.js?v=20261213.1';
import { landscape } from './console-landscape.js?v=20261213.1';

const TAU = Math.PI * 2;
const FPS = 24;
const PET_DELAY = 0.58;
const PICKUP = 13.15;
const route = [
    [0, 0], [37, 1], [74, -9], [107, -23], [144, -16], [193, 1], [226, 48], [225, 110],
    [187, 157], [145, 170], [98, 170], [56, 170], [16, 164], [-20, 144], [-48, 106], [-42, 48]
];

// Periodic Catmull-Rom curve. Knots are one second apart, with longer
// strides through the woods. The map and both runners sample the same path.
export function trail(time) {
    const i = Math.floor(time), u = time - i;
    const at = offset => route[((i + offset) % route.length + route.length) % route.length];
    const axis = n => {
        const a = at(-1)[n], b = at(0)[n], c = at(1)[n], d = at(2)[n];
        return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    };
    return { x: axis(0), y: axis(1) };
}

function onMap(p) {
    return { x: Math.round(21 + p.x * 0.226), y: Math.round(29 + p.y * 0.29) };
}

function mapArt(art, road) {
    return bitmap(124, 92, ctx => {
        // Give the lower LCD extra vertical room for its steep viewing angle.
        rect(ctx, '#173652', 0, 0, 124, 92);
        rect(ctx, '#4c9e9f', 1, 1, 122, 90);
        rect(ctx, '#ffea98', 2, 2, 79, 88);
        rect(ctx, '#75b76b', 3, 4, 77, 84);
        oval(ctx, '#b6d966', 40, 43, 37, 39);
        oval(ctx, '#e1e977', 24, 24, 18, 17);
        oval(ctx, '#efdf72', 20, 62, 15, 20);
        for (let y = 50; y < 88; y++) {
            const x = 47 + Math.sin(y * 0.18) * 2;
            rect(ctx, '#fff8ae', x - 7, y, 15);
            rect(ctx, '#47c9da', x - 6, y, 13);
            if (y % 5 === 0) rect(ctx, '#cffbe3', x - 3, y, 4);
        }
        for (const [x, y] of [[18, 9], [32, 7], [40, 10], [58, 10], [67, 14], [72, 21],
            [58, 28], [54, 36], [63, 39], [57, 45], [73, 61], [69, 78], [58, 81], [9, 73],
            [22, 84], [23, 36], [31, 41], [28, 50], [9, 13], [10, 22]]) {
            rect(ctx, '#6d553f', x - 1, y + 3, 3, 4);
            oval(ctx, '#1c6755', x, y, 4, 6);
            oval(ctx, '#4da74d', x, y - 2, 3, 4);
            rect(ctx, '#b2ed57', x - 2, y - 4, 2, 3);
        }
        for (const [color, r] of [['#ae793e', 3], ['#fff1a7', 2]]) {
            for (const point of road) {
                const p = onMap(point);
                rect(ctx, color, p.x - r, p.y - r, 2 * r + 1, 2 * r + 1);
            }
        }
        for (let x = 38; x < 57; x += 3) {
            rect(ctx, '#82423d', x, 73, 3, 11);
            rect(ctx, '#ea9854', x, 74, 2, 9);
        }
        for (const [x, y] of [[22, 19], [24, 59]]) {
            rect(ctx, '#7d4540', x - 5, y - 1, 11, 9);
            rect(ctx, '#fff8bc', x - 4, y, 9, 7);
            rect(ctx, '#704353', x - 1, y + 3, 3, 4);
            for (let i = 0; i <= 6; i++) rect(ctx, i === 6 ? '#932b3e' : '#f45535', x - i, y - 6 + i, 2 * i + 1);
        }
        rect(ctx, '#183951', 82, 2, 40, 88);
        rect(ctx, '#206577', 84, 4, 36, 63);
        oval(ctx, '#318895', 102, 35, 17, 29);
        oval(ctx, '#ffac45', 102, 36, 16, 24);
        oval(ctx, '#ffdc65', 102, 33, 15, 21);
        rect(ctx, '#53baa8', 84, 69, 36, 2);
        for (let i = 0; i < 3; i++) ctx.drawImage(art.heart, 86 + i * 11, 74, 10, 12);
    });
}

function sparkle(ctx, x, y, radius) {
    rect(ctx, '#ffe956', x - radius, y, radius * 2 + 1);
    rect(ctx, '#fffec0', x, y - radius, 1, 2 * radius + 1);
    rect(ctx, '#ffffff', x - 1, y - 1, 3, 3);
}

function drawMap(ctx, map, art, t, player) {
    ctx.drawImage(map, 0, 0);
    const { x, y } = onMap(player);
    const bob = Math.round(Math.sin(t * TAU * 2) * 2);
    oval(ctx, '#2b3b56', x, y, 4, 3);
    oval(ctx, '#ffffff', x, y, 2, 2);
    const pin = y - 10 + bob;
    for (let i = 0; i < 5; i++) rect(ctx, '#892337', x - i, pin + 8 - i, 2 * i + 1);
    oval(ctx, '#6a2442', x, pin, 5, 6);
    oval(ctx, '#ff4730', x, pin, 4, 5);
    oval(ctx, '#fffbea', x, pin, 2, 3);
    const joy = jump(t) > 0 || (t >= PICKUP && t < PICKUP + 1.35);
    const face = joy ? 'joy' : t % 4 < 0.15 && t > 1 ? 'blink' : 'open';
    ctx.drawImage(art.portrait[face], 85, 10 + bob - (joy ? 4 : 0), 34, 51);
    if (joy) {
        sparkle(ctx, 88, 14 - bob, 3);
        sparkle(ctx, 115, 50 + bob, 3);
    }
}

function jump(t) {
    const distance = (t - 11.45) / 0.43;
    return Math.max(0, 1 - distance ** 2);
}

function actors(art, t, player, pet) {
    const next = trail(t + 0.1);
    const dx = next.x - player.x, dy = next.y - player.y;
    const speed = Math.hypot(dx, dy);
    const direction = dx < 0 ? -1 : 1;
    const objects = [];
    const add = (p, draw) => objects.push({...p, draw});
    const sprint = t >= 4.5 && t < 8;
    for (let i = 0; i < (sprint ? 5 : 2); i++) {
        const age = (t * 3 + i / 5) % 1;
        const pos = trail(t - 0.12 - age * 0.44);
        const side = i % 2 ? 1 : -1;
        add(pos, ctx => {
            const size = Math.ceil((1 - age) * 2);
            if (!jump(t)) oval(ctx, '#fff3a9', side * (3 + age * 6), -4 * age, size, size);
            if (sprint) rect(ctx, '#ddef59', side * 8, -6 - age * 10, 3, 2);
        });
    }
    const frame = Math.floor(t * (sprint ? 24 : 16)) % 8;
    const facing = Math.abs(dx) >= Math.abs(dy) ? 'side' : dy > 0 ? 'front' : 'back';
    const pose = jump(t) ? art.jump : art.run[facing][frame];
    if (sprint) {
        add(trail(t - 0.14), ctx => {
            ctx.globalAlpha = 0.3;
            ctx.scale(direction, 1);
            ctx.drawImage(pose, -19, -25);
        });
    }
    add(player, ctx => {
        oval(ctx, '#58314877', 0, 0, 8, 3);
        ctx.scale(direction, 1);
        ctx.drawImage(pose, -19, -25 - Math.round(jump(t) * 17));
    });
    // Run abreast on the southbound stretch so the cap doesn't hide the sprout.
    pet.x -= Math.max(0, dy / speed) ** 2 * 14;
    add(pet, ctx => {
        oval(ctx, '#58314877', 0, 0, 5, 2);
        const hop = Math.round(4 * Math.abs(Math.sin(t * TAU * 2)) + jump(t - PET_DELAY) * 13);
        ctx.drawImage(art.pet[hop > 2 ? 1 : 0], -6, -13 - hop);
    });
    if (t < PICKUP) {
        add(trail(PICKUP), ctx => {
            const y = -16 + Math.round(Math.sin(t * TAU) * 2);
            ctx.drawImage(art.apple, -6, y, 12, 15);
            sparkle(ctx, 7, y, 2);
        });
    } else if (t < PICKUP + 1) {
        const elapsed = t - PICKUP;
        add(player, ctx => {
            ctx.drawImage(art.apple, -4, -38 - Math.round(elapsed * 10));
            for (let i = 0; i < 6; i++) {
                const a = i * TAU / 6;
                sparkle(ctx, Math.cos(a) * (10 + 17 * elapsed), Math.sin(a) * (10 + 17 * elapsed) - 14, 3);
            }
        });
    }
    return { objects, lead: dx / speed };
}

function drawWorld(ctx, scene, art, t, player) {
    const { objects, lead } = actors(art, t, player, trail(t - PET_DELAY));
    const angle = 0.19 * Math.sin(t * TAU / 8) - 0.09 * Math.cos(t * TAU / 16);
    const c = Math.cos(angle), s = Math.sin(angle), tilt = 0.7;
    const view = { c, s, tilt, angle };
    const x = 62 - 8 * lead, y = 60 + 5 * Math.cos(t * TAU / 8);
    ctx.setTransform(c, s * tilt, -s, c * tilt, x - player.x * c + player.y * s, y - (player.x * s + player.y * c) * tilt);
    ctx.drawImage(scene.ground, -170, -150);
    ctx.resetTransform();

    // Cull before sorting so only nearby props and actors enter the draw list.
    const visible = [];
    function project(item) {
        const dx = item.x - player.x, dy = item.y - player.y;
        const px = x + dx * c - dy * s, py = y + (dx * s + dy * c) * tilt;
        if (px > -32 && px < 156 && py > -22 && py < 150) visible.push({px, py, item});
    }
    scene.items.forEach(project);
    objects.forEach(project);
    visible.sort((a, b) => a.py - b.py);
    for (const {px, py, item} of visible) {
        ctx.save();
        ctx.translate(Math.round(px), Math.round(py));
        item.draw(ctx, view, t);
        ctx.restore();
    }
}

export function createGame(top, bottom) {
    const field = top.getContext('2d'), panel = bottom.getContext('2d');
    field.imageSmoothingEnabled = panel.imageSmoothingEnabled = false;
    const road = Array.from({length: route.length * FPS}, (_, i) => trail(i / FPS));
    const art = makeSprites(), scene = landscape(road, art), map = mapArt(art, road);
    // Accumulate in frames so a 1/24 s step advances by exactly one frame.
    let progress = 0, last = -1;
    return {
        draw(dt) {
            progress = (progress + dt * FPS) % road.length;
            const frame = Math.floor(progress);
            if (frame === last) return;
            last = frame;
            const t = frame / FPS, player = road[frame];
            drawWorld(field, scene, art, t, player);
            drawMap(panel, map, art, t, player);
        }
    };
}
