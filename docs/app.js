(function () {
	const $ = id => document.getElementById(id), form = $('form').elements, value = id => $(id).value.trim();
	let now = null;  // the code on screen

	function content() {
		switch (form.kind.value) {
			case 'wifi': return QR.wifi({ ssid: $('ssid').value, pass: $('pass').value, security: $('security').value, hidden: $('hidden-net').checked });
			case 'contact': return QR.contact({ first: value('first'), last: value('last'), phone: value('phone'), mail: value('mail'), org: value('org'), job: value('job'), site: value('site') });
			case 'email': return QR.email({ to: value('to'), subject: value('subject'), message: $('message').value.trim() });
			default: return value('text');
		}
	}

	function update() {
		const kind = form.kind.value;
		document.querySelectorAll('[data-kind]').forEach(el => { el.hidden = el.dataset.kind !== kind; });
		$('wifi-pass').hidden = $('security').value === 'nopass';
		const clear = $('clear').checked, look = { shape: form.shape.value, fg: $('fg').value, bg: clear ? null : $('bg').value };
		$('bg-label').classList.toggle('off', clear);
		$('bg').disabled = clear;

		const text = content();
		now = null;
		let note = '';
		if (text) {
			try {
				const rows = QR.pattern(text, form.level.value);
				now = { rows, look };
				const c = QR.contrast(look.fg, look.bg || '#ffffff');
				if (c.lighter) note = 'Many phones can\u2019t scan a light code on a dark background. Try swapping the colours.';
				else if (c.ratio < 4) note = 'These colours are close together, so it may not scan. Try a darker code or a lighter background.';
				else if (rows.length > 73) note = 'There\u2019s a lot in this code, so print it large. Less text makes it easier to scan.';
				else if (kind === 'wifi' && $('security').value !== 'nopass' && !$('pass').value) note = 'Add the password too, or set Security to No password.';
			} catch (e) {
				note = 'That\u2019s too much to fit in a QR code. Shorten it, or lower the toughness.';
			}
		}
		$('status').textContent = note;
		$('preview').classList.toggle('clear', clear && !!now);
		if (now) {
			$('preview').innerHTML = QR.svg(now.rows, now.look);  // only numbers and checked colours go in, never what you typed
			const image = $('preview').firstChild;
			image.setAttribute('role', 'img');
			image.setAttribute('aria-label', 'QR code preview');
		} else {
			$('preview').innerHTML = '<p class="muted">Your QR code will show up here.</p>';
		}
		for (const id of ['svg', 'png', 'copy', 'share']) $(id).disabled = !now;
	}

	// ── Saving ───────────────────────────────────

	const PIXELS = 2048;
	function png() {
		const side = now.rows.length + QR.BORDER * 2, canvas = document.createElement('canvas');
		// Whole pixels per square keeps the edges sharp
		const scale = Math.max(1, Math.round(PIXELS / side));
		canvas.width = canvas.height = side * scale;
		const ctx = canvas.getContext('2d');
		if (now.look.bg) { ctx.fillStyle = now.look.bg; ctx.fillRect(0, 0, canvas.width, canvas.height); }
		ctx.scale(scale, scale);
		ctx.fillStyle = now.look.fg;
		ctx.fill(new Path2D(QR.path(now.rows, now.look.shape)));
		return new Promise(done => canvas.toBlob(done, 'image/png'));
	}

	function save(blob, name) {
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = name;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
	}
	const flash = (button, text) => {
		const usual = button.dataset.usual = button.dataset.usual || button.textContent;
		button.textContent = text;
		setTimeout(() => { button.textContent = usual; }, 1500);
	};

	$('svg').addEventListener('click', () => save(new Blob([QR.svg(now.rows, now.look)], { type: 'image/svg+xml' }), 'qr-code.svg'));
	$('png').addEventListener('click', async () => save(await png(), 'qr-code.png'));
	$('copy').addEventListener('click', async () => {
		try {
			// Safari needs the promise itself, started while it still counts as your tap
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]);
			flash($('copy'), 'Copied');
		} catch (e) {
			flash($('copy'), 'Couldn\u2019t copy');
		}
	});

	// Phones: share the picture, which is also how to save it to Photos on an iPhone
	const canShare = navigator.canShare && navigator.canShare({ files: [new File([''], 'qr-code.png', { type: 'image/png' })] });
	$('share').hidden = !canShare;
	let ready = null;  // made ahead of time: sharing has to start right at the tap
	if (canShare) {
		$('share').addEventListener('click', async () => {
			if (!ready) return;
			try { await navigator.share({ files: [new File([ready], 'qr-code.png', { type: 'image/png' })] }); } catch (e) {}  // closing the share sheet lands here too
		});
	}

	let timer;
	function changed() {
		update();
		ready = null;
		clearTimeout(timer);
		if (canShare && now) timer = setTimeout(async () => { ready = await png(); }, 250);
	}
	$('form').addEventListener('input', changed);
	$('form').addEventListener('submit', e => e.preventDefault());
	changed();
})();
