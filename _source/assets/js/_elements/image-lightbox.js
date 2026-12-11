/* ----------------------------------------------------------------------------
Image lightbox using the native dialog element.
---------------------------------------------------------------------------- */

export default class ImageLightbox extends HTMLElement {
	constructor() {
		super();
		this.handleTriggerClick = this.handleTriggerClick.bind(this);
		this.handleCloseClick = this.handleCloseClick.bind(this);
		this.handleDialogClick = this.handleDialogClick.bind(this);
		this.handleDialogClose = this.handleDialogClose.bind(this);
	}

	connectedCallback() {
		this.trigger = this.querySelector(
			'.software-gallery__trigger, .software-thumbnail__trigger',
		);
		this.dialog = this.querySelector('dialog');
		this.closeButton = this.querySelector('.software-lightbox__close');

		if (!this.trigger || !this.dialog || !this.closeButton) return;

		this.trigger.addEventListener('click', this.handleTriggerClick);
		this.closeButton.addEventListener('click', this.handleCloseClick);
		this.dialog.addEventListener('click', this.handleDialogClick);
		this.dialog.addEventListener('close', this.handleDialogClose);
	}

	disconnectedCallback() {
		if (!this.trigger || !this.dialog || !this.closeButton) return;

		this.trigger.removeEventListener('click', this.handleTriggerClick);
		this.closeButton.removeEventListener('click', this.handleCloseClick);
		this.dialog.removeEventListener('click', this.handleDialogClick);
		this.dialog.removeEventListener('close', this.handleDialogClose);
	}

	handleTriggerClick() {
		if (!this.dialog.open) {
			this.dialog.showModal();
		}
	}

	handleCloseClick() {
		this.dialog.close();
	}

	handleDialogClick(event) {
		if (event.target === this.dialog) {
			this.dialog.close();
		}
	}

	handleDialogClose() {
		this.trigger.focus();
	}
}

window.customElements.define('image-lightbox', ImageLightbox);
