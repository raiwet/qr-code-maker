(function () {
	const $ = id => document.getElementById(id), form = $('form').elements, value = id => $(id).value.trim();
	let currentCode = null;  // the code on screen

	function content() {
		switch (form.kind.value) {
			case 'wifi': return QR.wifi({ ssid: $('wifi-name').value, pass: $('wifi-password').value, security: $('wifi-security').value, hidden: $('wifi-hidden').checked });
			case 'contact': return QR.contact({ first: value('contact-first-name'), last: value('contact-last-name'), phone: value('contact-phone'), mail: value('contact-email'), org: value('contact-company'), job: value('contact-job'), site: value('contact-website') });
			case 'email': return QR.email({ to: value('email-to'), subject: value('email-subject'), message: $('email-message').value.trim() });
			default: return value('text');
		}
	}

	function update() {
		const kind = form.kind.value;
		document.querySelectorAll('[data-kind]').forEach(el => { el.hidden = el.dataset.kind !== kind; });
		$('wifi-password-box').hidden = $('wifi-security').value === 'nopass';
		const clear = $('no-background').checked, look = { shape: form.shape.value, fg: $('code-colour').value, bg: clear ? null : $('background-colour').value };
		$('background-label').classList.toggle('off', clear);
		$('background-colour').disabled = clear;

		const text = content();
		currentCode = null;
		let note = '';
		if (text) {
			try {
				const rows = QR.pattern(text, form.level.value);
				currentCode = { rows, look };
				const c = QR.contrast(look.fg, look.bg || '#ffffff');
				if (c.lighter) note = 'Many phones can\u2019t scan a light code on a dark background. Try swapping the colours.';
				else if (c.ratio < 4) note = 'These colours are close together, so it may not scan. Try a darker code or a lighter background.';
				else if (rows.length > 73) note = 'There\u2019s a lot in this code, so print it large. Less text makes it easier to scan.';
				else if (kind === 'wifi' && $('wifi-security').value !== 'nopass' && !$('wifi-password').value) note = 'Add the password too, or set Security to No password.';
			} catch (e) {
				note = 'That\u2019s too much to fit in a QR code. Shorten it, or lower the toughness.';
			}
		}
		$('status').textContent = note;
		$('preview').classList.toggle('clear', clear && !!currentCode);
		if (currentCode) {
			$('preview').innerHTML = QR.svg(currentCode.rows, currentCode.look);  // only numbers and checked colours go in, never what you typed
			const image = $('preview').firstChild;
			image.setAttribute('role', 'img');
			image.setAttribute('aria-label', 'QR code preview');
		} else {
			$('preview').innerHTML = '<p class="muted">Your QR code will show up here.</p>';
		}
		for (const id of ['download-svg', 'download-png', 'copy', 'share']) $(id).disabled = !currentCode;
	}

	// ── Saving ───────────────────────────────────

	const PIXELS = 2048;
	function makePng() {
		const side = currentCode.rows.length + QR.BORDER * 2, canvas = document.createElement('canvas');
		// Whole pixels per square keeps the edges sharp
		const scale = Math.max(1, Math.round(PIXELS / side));
		canvas.width = canvas.height = side * scale;
		const ctx = canvas.getContext('2d');
		if (currentCode.look.bg) { ctx.fillStyle = currentCode.look.bg; ctx.fillRect(0, 0, canvas.width, canvas.height); }
		ctx.scale(scale, scale);
		ctx.fillStyle = currentCode.look.fg;
		ctx.fill(new Path2D(QR.path(currentCode.rows, currentCode.look.shape)));
		return new Promise(done => canvas.toBlob(done, 'image/png'));
	}

	function downloadFile(blob, name) {
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = name;
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
	}
	const flashStatus = (button, text) => {
		const usual = button.dataset.usual = button.dataset.usual || button.textContent;
		button.textContent = text;
		setTimeout(() => { button.textContent = usual; }, 1500);
	};

	$('download-svg').addEventListener('click', () => downloadFile(new Blob([QR.svg(currentCode.rows, currentCode.look)], { type: 'image/svg+xml' }), 'qr-code.svg'));
	$('download-png').addEventListener('click', async () => downloadFile(await makePng(), 'qr-code.png'));
	$('copy').addEventListener('click', async () => {
		try {
			// Safari needs the promise itself, started while it still counts as your tap
			await navigator.clipboard.write([new ClipboardItem({ 'image/png': makePng() })]);
			flashStatus($('copy'), 'Copied');
		} catch (e) {
			flashStatus($('copy'), 'Couldn\u2019t copy');
		}
	});

	// Phones: share the picture, which is also how to save it to Photos on an iPhone
	const canShare = navigator.canShare && navigator.canShare({ files: [new File([''], 'qr-code.png', { type: 'image/png' })] });
	$('share').hidden = !canShare;
	let whenReady = null;  // made ahead of time: sharing has to start right at the tap
	if (canShare) {
		$('share').addEventListener('click', async () => {
			if (!whenReady) return;
			try { await navigator.share({ files: [new File([whenReady], 'qr-code.png', { type: 'image/png' })] }); } catch (e) {}  // closing the share sheet lands here too
		});
	}

	let timer;
	function changed() {
		update();
		whenReady = null;
		clearTimeout(timer);
		if (canShare && currentCode) timer = setTimeout(async () => { whenReady = await makePng(); }, 250);
	}
	$('form').addEventListener('input', changed);
	$('form').addEventListener('submit', e => e.preventDefault());
	changed();
})();
