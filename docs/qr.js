// ═════════════════════════════════════════════
// What goes in the code, and drawing it. Nothing in this part touches the page.
// ═════════════════════════════════════════════
const QR = (function () {
	// ── The text for each kind ───────────────────

	const wifiEscape = s => s.replace(/([\\;,:"])/g, '\\$1');
	const cardEscape = s => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

	function wifi({ ssid, pass, security, hidden }) {
		if (!ssid) return '';
		const open = security === 'nopass';
		return `WIFI:T:${security};S:${wifiEscape(ssid)};${open ? '' : `P:${wifiEscape(pass)};`}${hidden ? 'H:true;' : ''};`;
	}

	function contact(c) {
		const name = [c.first, c.last].filter(Boolean).join(' ') || c.org;
		if (!name) return '';
		return ['BEGIN:VCARD', 'VERSION:3.0', `N:${cardEscape(c.last)};${cardEscape(c.first)};;;`, `FN:${cardEscape(name)}`,
			c.org && `ORG:${cardEscape(c.org)}`, c.job && `TITLE:${cardEscape(c.job)}`, c.phone && `TEL;TYPE=CELL:${c.phone}`,
			c.mail && `EMAIL:${c.mail}`, c.site && `URL:${c.site}`, 'END:VCARD'].filter(Boolean).join('\r\n');
	}

	function email({ to, subject, message }) {
		if (!to) return '';
		const extra = [subject && 'subject=' + encodeURIComponent(subject), message && 'body=' + encodeURIComponent(message.replace(/\r?\n/g, '\r\n'))].filter(Boolean);
		return 'mailto:' + to + (extra.length ? '?' + extra.join('&') : '');
	}

	// ── The pattern: rows of true (dark) and false ──

	function pattern(text, level) {
		qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
		const code = qrcode(0, level);  // 0: the smallest size that fits
		code.addData(text, /^\d+$/.test(text) ? 'Numeric' : /^[0-9A-Z $%*+\-./:]+$/.test(text) ? 'Alphanumeric' : 'Byte');
		code.make();
		const size = code.getModuleCount();
		return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => code.isDark(y, x)));
	}

	// ── One SVG path for the whole pattern ───────
	// Used for the SVG and, through Path2D, for the PNG, so they always match.

	const BORDER = 4;  // blank squares around it, which scanners rely on

	// A box with its own radius on each corner (top left, top right, bottom right, bottom left)
	function box(x, y, w, [a, b, c, d]) {
		const arc = (r, dx, dy) => r ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : '';
		return `M${x + a} ${y}h${w - a - b}${arc(b, b, b)}v${w - b - c}${arc(c, -c, c)}h${-(w - c - d)}${arc(d, -d, -d)}v${-(w - d - a)}${arc(a, a, -a)}z`;
	}
	// The same box the other way around, which cuts a hole
	function hole(x, y, w, r) {
		return `M${x + r} ${y}a${r} ${r} 0 0 0 ${-r} ${r}v${w - 2 * r}a${r} ${r} 0 0 0 ${r} ${r}h${w - 2 * r}a${r} ${r} 0 0 0 ${r} ${-r}v${-(w - 2 * r)}a${r} ${r} 0 0 0 ${-r} ${-r}z`;
	}

	function path(rows, shape) {
		const size = rows.length, dark = (x, y) => x >= 0 && y >= 0 && x < size && y < size && rows[y][x];
		let d = '';
		if (shape === 'square') {
			// Runs of dark squares as single bars
			for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
				if (!rows[y][x]) continue;
				let run = 1;
				while (dark(x + run, y)) run++;
				d += `M${x + BORDER} ${y + BORDER}h${run}v1h${-run}z`;
				x += run;
			}
			return d;
		}
		// The three big corner eyes are drawn whole, so they stay easy to find
		const eyes = [[0, 0], [size - 7, 0], [0, size - 7]], inEye = (x, y) => eyes.some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
		// and only slightly rounded: rounder ones look nice, but some scanners miss them
		const r = [0.9, 0.4, 0.5], all = v => [v, v, v, v];
		for (const [x, y] of eyes) d += box(x + BORDER, y + BORDER, 7, all(r[0])) + hole(x + BORDER + 1, y + BORDER + 1, 5, r[1]) + box(x + BORDER + 2, y + BORDER + 2, 3, all(r[2]));
		for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
			if (!rows[y][x] || inEye(x, y)) continue;
			if (shape === 'dots') { d += box(x + BORDER, y + BORDER, 1, all(0.5)); continue; }
			// A corner is round only where nothing touches it on either side
			const up = dark(x, y - 1), down = dark(x, y + 1), left = dark(x - 1, y), right = dark(x + 1, y), c = (a, b) => a || b ? 0 : 0.5;
			d += box(x + BORDER, y + BORDER, 1, [c(up, left), c(up, right), c(down, right), c(down, left)]);
		}
		return d;
	}

	function svg(rows, { shape, fg, bg }) {
		const side = rows.length + BORDER * 2;
		return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" width="${side * 10}" height="${side * 10}"${shape === 'square' ? ' shape-rendering="crispEdges"' : ''}>`
			+ (bg ? `<rect width="${side}" height="${side}" fill="${bg}"/>` : '') + `<path fill="${fg}" d="${path(rows, shape)}"/></svg>`;
	}

	// How different two colours look, from 1 (the same) to 21 (black on white). lighter: is a lighter than b?
	function contrast(a, b) {
		const light = hex => {
			const [r, g, c] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
			return 0.2126 * r + 0.7152 * g + 0.0722 * c;
		};
		const x = light(a), y = light(b);
		return { ratio: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), lighter: x > y };
	}

	return { wifi, contact, email, pattern, path, svg, contrast, BORDER };
})();
