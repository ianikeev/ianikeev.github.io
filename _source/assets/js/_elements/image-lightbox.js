/* ----------------------------------------------------------------------------
Image lightbox using the native dialog element.
---------------------------------------------------------------------------- */

export default class ImageLightbox extends HTMLElement {
	constructor() {
		super();

		this.scale = 1;
		this.fitScale = 1;
		this.offsetX = 0;
		this.offsetY = 0;
		this.pointer = null;

		this.handleTriggerClick = this.handleTriggerClick.bind(this);
		this.handleCloseClick = this.handleCloseClick.bind(this);
		this.handleDialogClick = this.handleDialogClick.bind(this);
		this.handleDialogClose = this.handleDialogClose.bind(this);
		this.handleKeyDown = this.handleKeyDown.bind(this);
		this.handleWheel = this.handleWheel.bind(this);
		this.handlePointerDown = this.handlePointerDown.bind(this);
		this.handlePointerMove = this.handlePointerMove.bind(this);
		this.handlePointerUp = this.handlePointerUp.bind(this);
		this.handleResize = this.handleResize.bind(this);
		this.handleImageLoad = this.handleImageLoad.bind(this);
	}

	connectedCallback() {
		this.trigger = this.querySelector(
			'.software-gallery__trigger, .software-thumbnail__trigger',
		);
		this.dialog = this.querySelector('dialog');
		this.closeButton = this.querySelector('.software-lightbox__close');
		this.viewport = this.querySelector('.software-lightbox__viewport');
		this.image = this.querySelector('.software-lightbox__image');

		if (
			!this.trigger ||
			!this.dialog ||
			!this.closeButton ||
			!this.viewport ||
			!this.image
		) {
			return;
		}

		this.trigger.addEventListener('click', this.handleTriggerClick);
		this.closeButton.addEventListener('click', this.handleCloseClick);
		this.dialog.addEventListener('click', this.handleDialogClick);
		this.dialog.addEventListener('close', this.handleDialogClose);
		this.dialog.addEventListener('keydown', this.handleKeyDown);
		this.viewport.addEventListener('wheel', this.handleWheel, {
			passive: false,
		});
		this.viewport.addEventListener('pointerdown', this.handlePointerDown);
		this.viewport.addEventListener('pointermove', this.handlePointerMove);
		this.viewport.addEventListener('pointerup', this.handlePointerUp);
		this.viewport.addEventListener('pointercancel', this.handlePointerUp);
		this.image.addEventListener('load', this.handleImageLoad);
		window.addEventListener('resize', this.handleResize);
	}

	disconnectedCallback() {
		if (!this.trigger || !this.dialog || !this.closeButton) return;

		this.trigger.removeEventListener('click', this.handleTriggerClick);
		this.closeButton.removeEventListener('click', this.handleCloseClick);
		this.dialog.removeEventListener('click', this.handleDialogClick);
		this.dialog.removeEventListener('close', this.handleDialogClose);
		this.dialog.removeEventListener('keydown', this.handleKeyDown);
		this.viewport.removeEventListener('wheel', this.handleWheel);
		this.viewport.removeEventListener('pointerdown', this.handlePointerDown);
		this.viewport.removeEventListener('pointermove', this.handlePointerMove);
		this.viewport.removeEventListener('pointerup', this.handlePointerUp);
		this.viewport.removeEventListener('pointercancel', this.handlePointerUp);
		this.image.removeEventListener('load', this.handleImageLoad);
		window.removeEventListener('resize', this.handleResize);
	}

	handleImageLoad() {
		if (this.dialog.open) {
			this.fitImage();
		}
	}

	handleTriggerClick() {
		if (!this.dialog.open) {
			this.dialog.showModal();

			requestAnimationFrame(() => this.fitImage());
		}
	}

	handleCloseClick() {
		this.dialog.close();
	}

	handleDialogClick(event) {
		if (event.target === this.dialog) {
			this.dialog.close();
			return;
		}

		if (event.target !== this.viewport) return;

		const bounds = this.image.getBoundingClientRect();
		const outsideImage =
			event.clientX < bounds.left ||
			event.clientX > bounds.right ||
			event.clientY < bounds.top ||
			event.clientY > bounds.bottom;

		if (outsideImage) {
			this.dialog.close();
		}
	}

	handleDialogClose() {
		this.resetImage();
		this.trigger.focus();
	}

	handleKeyDown(event) {
		if (!event.ctrlKey && !event.metaKey) return;

		if (event.key === '+' || event.key === '=' || event.key === 'Add') {
			event.preventDefault();
			this.zoomAt(1.25);
		} else if (
			event.key === '-' ||
			event.key === '_' ||
			event.key === 'Subtract'
		) {
			event.preventDefault();
			this.zoomAt(0.8);
		} else if (event.key === '0') {
			event.preventDefault();
			this.fitImage();
		}
	}

	fitImage() {
		if (!this.image.naturalWidth || !this.image.naturalHeight) return;

		const availableWidth = this.viewport.clientWidth;
		const availableHeight = this.viewport.clientHeight;

		if (!availableWidth || !availableHeight) return;

		this.fitScale = Math.min(
			availableWidth / this.image.naturalWidth,
			availableHeight / this.image.naturalHeight,
			1,
		);

		this.scale = this.fitScale;
		this.offsetX = 0;
		this.offsetY = 0;
		this.updateImage();
	}

	resetImage() {
		this.scale = 1;
		this.fitScale = 1;
		this.offsetX = 0;
		this.offsetY = 0;
		this.pointer = null;
		this.viewport?.classList.remove('is-zoomed', 'is-dragging');

		if (this.image) {
			this.image.style.transform = '';
		}
	}

	zoomAt(factor, pointX = 0, pointY = 0) {
		if (!this.fitScale) return;
		const maxScale = this.fitScale * 5;
		const nextScale = Math.max(
			this.fitScale,
			Math.min(maxScale, this.scale * factor),
		);
		const ratio = nextScale / this.scale;

		this.offsetX = pointX - (pointX - this.offsetX) * ratio;
		this.offsetY = pointY - (pointY - this.offsetY) * ratio;
		this.scale = nextScale;

		this.updateImage();
	}

	handleWheel(event) {
		event.preventDefault();

		const bounds = this.viewport.getBoundingClientRect();
		const pointX = event.clientX - bounds.left - bounds.width / 2;
		const pointY = event.clientY - bounds.top - bounds.height / 2;

		this.zoomAt(event.deltaY < 0 ? 1.15 : 1 / 1.15, pointX, pointY);
	}

	handlePointerDown(event) {
		if (this.scale <= this.fitScale || event.button !== 0) return;

		this.pointer = {
			id: event.pointerId,
			x: event.clientX,
			y: event.clientY,
		};

		this.viewport.setPointerCapture(event.pointerId);
		this.viewport.classList.add('is-dragging');
	}

	handlePointerMove(event) {
		if (!this.pointer || event.pointerId !== this.pointer.id) return;

		this.offsetX += event.clientX - this.pointer.x;
		this.offsetY += event.clientY - this.pointer.y;

		this.pointer.x = event.clientX;
		this.pointer.y = event.clientY;

		this.updateImage();
	}

	handlePointerUp(event) {
		if (!this.pointer || event.pointerId !== this.pointer.id) return;

		this.pointer = null;
		this.viewport.classList.remove('is-dragging');

		if (this.viewport.hasPointerCapture(event.pointerId)) {
			this.viewport.releasePointerCapture(event.pointerId);
		}
	}

	handleResize() {
		if (this.dialog.open) {
			this.fitImage();
		}
	}

	updateImage() {
		this.image.style.transform = `translate(-50%, -50%) translate(${this.offsetX}px, ${this.offsetY}px) scale(${this.scale})`;
		this.viewport.classList.toggle('is-zoomed', this.scale > this.fitScale);
	}
}

window.customElements.define('image-lightbox', ImageLightbox);
