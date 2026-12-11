---
layout: base.html
title: Software
permalink: /software/
---

<main class="grid">

# Software

A collection of software projects, tools, and experiments.

<section class="software-project">

## Niori

**{{ app.one_liner }}**

A personal medical history project focused on data ownership, local-first
operation, and keeping medical records in formats you can take with you.

{% softwareThumbnail "niori" %}

{{ app.status }}

[Project details](/software/niori/) · [Build log](/blog/)

</section>

<section class="software-project">

## Niori PDF

{% softwareThumbnail "niori-pdf" %}

**Generate PDF documents entirely in Emacs Lisp.**

Niori PDF is an Emacs Lisp library for creating PDF documents and typeset
reports without requiring an external toolchain by default. It requires
Emacs 27.1 or later.

[Project details](/software/niori-pdf/) · [Source code](https://github.com/ianikeev/niori-pdf)

</section>

</main>
