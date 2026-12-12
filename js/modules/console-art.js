// Tiny indexed sprites. One source pixel is one pixel on the handheld.
const palette = {
    '#': '#20223c', k: '#302945', b: '#44395a', d: '#78435a', m: '#b46046', o: '#ec8840',
    r: '#ac3041', R: '#ef4435', O: '#ff922c', Y: '#ffd34f', y: '#fff19a', w: '#fffce0',
    p: '#ff8975', f: '#ffc280', F: '#ffe3a4', W: '#ffffff', s: '#9ecfd3', a: '#507394',
    n: '#283e65', B: '#2e688d', t: '#248997', T: '#41c7bc', C: '#90f6db', v: '#194451',
    g: '#186552', G: '#3d9e50', L: '#8eda3c', l: '#cef449'
};

export function bitmap(w, h, paint, options) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', options);
    ctx.imageSmoothingEnabled = false;
    paint(ctx);
    return canvas;
}

export function rect(ctx, color, x, y, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// Integer spans keep outlines crisp even at 1x.
export function oval(ctx, color, x, y, rx, ry) {
    for (let i = -ry; i <= ry; i++) {
        const r = Math.round(rx * Math.sqrt(1 - (i / (ry + 0.25)) ** 2));
        rect(ctx, color, x - r, y + i, 2 * r + 1, 1);
    }
}

function sprite(rows) {
    return bitmap(Math.max(...rows.map(row => row.length)), rows.length, ctx => {
        rows.forEach((row, y) => [...row].forEach((key, x) => {
            if (palette[key]) rect(ctx, palette[key], x, y);
        }));
    });
}

const cap = [
    '.....#######',
    '...##TCCCTTT##',
    '..#TCCCTTTTttt#',
    '.#TCCTTttt##tt##',
    '.#TTTtttt#YY##YY#',
    '##ttt####YwYO#YO#',
    '#n###bbbb#OO#d##',
    '.#nb##mmm#####tt##',
    '.#bdmmddmfffff###',
    '..#mdmFdmFw#FF#',
    '..#ddmfFfFF#FF#',
    '...#bdffFFppFF#',
    '....##dffFFFF#',
    '....#ROOOOOO#',
    '...#RRRRRRRO#'
];
const front = [
    ...cap.slice(0, 3),
    '.#TCCTTTTTtttt#',
    '.#tt####tt####t#',
    '###dYwYOddYwYOd#',
    '#nnbYOOObbYOOOb#',
    '.#t##########t#',
    '.#dmmdffffdmmd#',
    '..#dFw#FF#wFd#',
    '..#fFF#FF#FFf#',
    '..#fppFFFFppf#',
    '...#ffFddFff#',
    '...#ROOOOOOR#',
    '...#RRRRRRRO#'
];
const back = [
    ...front.slice(0, 4),
    '.#TTTTTtttttttt#',
    '.#tttttttttttBB#',
    '##BBBBBBBBBBBnn#',
    '#n###bbbbbb####n#',
    '.#bmmmmmmdmmdmm#',
    '.#dmdmmmmmdmdmd#',
    '..#dddddddddmd#',
    '..#bdddbddd#bd#',
    '...##bdbbbb###',
    '....#OOOOORR#',
    '...#RRRRRRRO#'
];
const boots = [
    ['..#nn#..#nn#', '.#dd#....#dd#', '#mm#.....#mmo#', '.##.......####'],
    ['...#nn##nn#', '..#dd#.##m#', '..#mm#.#mmo#', '...##...###'],
    ['....#nnnn#', '....#ddn#', '....#mmo#', '....####'],
    ['...#nn##nn#', '...#dd#.#m#', '..#mmo#.#mm#', '...###...##']
];

function runner(phase, head, body, feet, side, jumping = false) {
    const stride = jumping ? 0 : phase % 4;
    const lift = stride === 0 || stride === 3 ? 1 : 0;
    return bitmap(30, 25, ctx => {
        ctx.drawImage(feet[stride], 13, 20 - lift);
        ctx.drawImage(body, 13, 15 - lift);
        if (side) {
            const dx = jumping ? 4 : Math.round(Math.cos(phase * Math.PI / 4) * 3);
            const y = (jumping ? 13 : 16) - lift;
            rect(ctx, palette['#'], 18 + dx, y, 5, 4);
            rect(ctx, palette.T, 19 + dx, y + 1, 3, 2);
            rect(ctx, palette.f, 21 + dx, y + 1, 2, 2);
        }
        for (let i = 0; i < 13; i++) {
            const y = 13 - lift + Math.round(1.4 * Math.sin(phase * Math.PI / 4 - i * 0.43)) - (jumping ? Math.floor(i / 4) : 0);
            rect(ctx, palette.k, 13 - i, y - 1, 1, 5);
            rect(ctx, palette.R, 13 - i, y, 1, i === 12 ? 1 : 3);
            rect(ctx, palette.O, 13 - i, y);
        }
        ctx.drawImage(head, 10, 1 - lift);
    });
}

const sprout = [
    '..ggg....ggg',
    '.gllLg..gLLLg',
    '..gGLGggLGgg',
    '...ggGgGgg',
    '.##..ggg..##',
    '.#w######ww#',
    '.#wwwwwwwww#',
    '#wwwwwwwwwww#',
    '#www#www#www#',
    '#wpp#wFw#ppw#',
    '.#FwwwwwwwF#',
    '..#fFFFFFf#',
    '...##...##'
];

function portrait(eyes) {
    const face = [
        '.....ggggg.......gggggg',
        '....gllllLgg...ggllllLLg',
        '.....gLLllLLg.gllLLLGGg',
        '......ggGLLLGgLLLGgggg',
        '........gggGGgGggg',
        '...........ggGg',
        '...##.......ggg.....##',
        '..#ww###....gg...###ww#',
        '..#wwwFw#########wFwww#',
        '..#wFppFwwwwwwwwwFppFw#',
        '..#wFpfwwwwwwwwwwwfpFw#',
        '..#wFwwwwwwwwwwwwwwwFw#',
        '..#wwwwwwwwwwwwwwwwwww#',
        '.#wwwwwwwwwwwwwwwwwwwww#',
        '.#wwwwwwwwwwwwwwwwwwwww#',
        '#wwwwwwwwwwwwwwwwwwwwwww#',
        '#wwwwwwwwwwwwwwwwwwwwwww#',
        '#wwwwwwwwwwwwwwwwwwwwwww#',
        '#wwwppppwwwwwwwwwppppwww#',
        '.#wwppppwwwwwwwwwppppww#',
        '.#FwwwwwwwwwwwwwwwwwwwF#',
        '..#FFwwwwwwwwwwwwwwwFF#',
        '...#fFFwwwwwwwwwwwFFf#',
        '....##ffFFFFFFFFFff##',
        '......###fffffff###',
        '.........#######'
    ];
    return bitmap(25, 26, ctx => {
        ctx.drawImage(sprite(face), 0, 0);
        for (const x of [6, 16]) {
            const eye = eyes === 'blink' ? ['###'] : eyes === 'joy' ? ['.#.', '#.#'] : ['###', '#W#', '###', '###'];
            ctx.drawImage(sprite(eye), x, eyes === 'blink' ? 17 : 14);
        }
        ctx.drawImage(sprite(eyes === 'joy' ? ['#####', '.#R#', '.#p#', '..#'] : ['#.k.#', '.#.#']), 10, 18);
    });
}

export function makeSprites() {
    const feet = boots.map(sprite);
    const heads = { side: sprite(cap), front: sprite(front), back: sprite(back) };
    const bodies = {
        side: sprite(['..#YdddTB#', '.#oomdCTYB#', '.#om#ttTBB#', '.#dd#BnnYY#', '..##nnnnnn#']),
        front: sprite(['..#TtYYtT#', '.#CYTttTYC#', '#ftYBTTBYtf#', '.#fBnnnnBf#', '..#nnnnnn#']),
        back: sprite(['..#dYYYYd#', '.#dtoooddt#', '#ftdYYmmdtf#', '.#ndoommdn#', '..#nnnnnn#'])
    };
    const run = {};
    for (const facing of Object.keys(heads)) {
        run[facing] = Array.from({ length: 8 }, (_, i) => runner(i, heads[facing], bodies[facing], feet, facing === 'side'));
    }
    return {
        run,
        jump: runner(0, heads.side, bodies.side, feet, true, true),
        pet: [
            sprite(sprout),
            sprite(['.ggg.......ggg', 'gllLg....gLLLg', '.ggGLggggLGgg', '...ggGGGgg', ...sprout.slice(4, -1), '..##.....##'])
        ],
        portrait: { open: portrait(), blink: portrait('blink'), joy: portrait('joy') },
        heart: sprite(['.##..##', '#wwRRRR#', '#wRRRRR#', '#RRRRRR#', '.#RRRr#', '..#Rr#', '...##']),
        apple: sprite(['....#ggg', '...#gLLg', '...#ggg', '.##d###', '#RROWOR#', '#RwRRRR#', '#RRRRRr#', '#RRRrrr#', '.#rrdr#', '..####']),
        flower: sprite(['..w', '.wYw', '..w.g', 'g.Gg', '.gg']),
        grass: [sprite(['.G....L', '.L.G.L', 'gL.LLG', '.gGGg']), sprite(['..G...L', '..L.G.L', '.gLLLG', '.gGGg'])],
        pumpkin: sprite(['....gLgg', '..ggGgg', '.dOOOYOd', 'dOYYOYYOOd', 'dYOoOOoYOd', 'doOoOOoOod', '.dmooommd', '..dddddd'])
    };
}
