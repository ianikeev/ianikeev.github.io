---
layout: base.html
title: Niori PDF
permalink: /software/niori-pdf/
---

<main class="grid">

# niori-pdf
**Generate PDF files entirely in Emacs Lisp — no LaTeX or Ghostscript, and no external toolchain required by default.**
`niori-pdf` is an Emacs Lisp PDF generation library, ported from the core of [cl-pdf](https://github.com/mbattyani/cl-pdf) and a practical subset of its companion layout engine, [cl-typesetting](https://github.com/mbattyani/cl-typesetting).
It was developed so that [Niori](/software/niori/) and other standalone Emacs-based applications can export reports and documents as PDF files without an external toolchain.
{% softwareGallery "niori-pdf" %}

## Features
- **PDF generation:** PDF 1.4 object model, document and page management, streams, compression, and classic cross-reference tables.
- **Fonts:** Base-14 fonts, TrueType, OpenType/CFF, TrueType collections, and Type 1 font embedding with glyph subsetting.
- **Graphics and images:** Vector graphics, transformations, transparency, JPEG and PNG support, and links.
- **Typesetting:** Knuth–Plass paragraph layout, hyphenation in ten languages, headings, lists, footnotes, tables, floats, images, multi-column layouts, and automatic pagination.
- **Interactive and generated content:** AcroForms, Code 128 and Code 39 barcodes, EAN-13, QR codes, pie and bar charts, and document outlines.
- **Archival output:** PDF/A-2b support for long-term document preservation.
## Installation
Requires Emacs 27.1 or later.
Until the package is available through MELPA, install from a Git checkout:
```elisp
(add-to-list 'load-path "/path/to/niori-pdf")
(require 'niori-pdf)
```
The MELPA recipe is available in the [MELPA pull request](https://github.com/melpa/melpa/pull/10354). Package availability is subject to its acceptance and publication.
## Documentation
- [User guide](/guides/niori-pdf-user-guide/)
- [Complete reference manual](/documentation/niori-pdf/)
- [Source code on GitHub](https://github.com/ianikeev/niori-pdf)
- [Release v0.1.1](https://github.com/ianikeev/niori-pdf/releases/tag/v0.1.1)
## AI assistance
The initial port from Common Lisp to Emacs Lisp was performed with assistance from Z.ai's GLM-5.3-Flash. The generated code was subsequently reviewed, adapted, and tested by Igor Anikeev. The project README documents this process and attribution.
</main>
