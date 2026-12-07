---
layout: base.html
title: OpenPGP
description: OpenPGP identity, public certificate, cryptographic algorithms, and verification instructions.
permalink: /security/openpgp/
---

<main class="grid">

## OpenPGP identity

I use OpenPGP for cryptographic identity, Git commit and release-tag
signatures, and encryption.

My public certificate is available for download:

[Download my OpenPGP public certificate](/keys/igor-anikeev.asc)

### Primary key fingerprint

```text
0EBB F308 06E4 FCAF 47BA  6CE7 D425 66F8 C15E 7FDA
```

**User ID:** Igor Anikeev <igor@twoladsandacat.com>

The fingerprint above identifies the primary certification key. It is
the value you should verify when establishing trust in this certificate.

## Key structure

The certificate uses a primary certification key and dedicated subkeys
for signing and encryption.

| Purpose | Algorithm | Expiration |
|---|---|---|
| Primary certification | Brainpool P512 | 2028-12-04 |
| Signing | Ed25519 | 2027-12-05 |
| Encryption | Kyber1024 / Brainpool P384 hybrid | 2027-12-05 |

The primary key certifies the identity and manages the certificate's
subkeys. The signing and encryption subkeys perform their respective
operations independently of the primary key.

This separation allows subkeys to be renewed or replaced without
changing the primary identity.

## Cryptographic design

The certificate combines established elliptic-curve cryptography with
post-quantum cryptography for encryption.

- **Brainpool P512** is used for the primary certification key.
- **Ed25519** is used for digital signatures.
- **Kyber1024 / Brainpool P384** is used for the encryption subkey.

The encryption subkey uses a hybrid approach, combining a
post-quantum key-encapsulation mechanism from the Kyber family with
classical elliptic-curve cryptography using Brainpool P384.

The purpose of this combination is to provide protection against
both conventional cryptographic attacks and potential attacks using
sufficiently capable quantum computers, while retaining a classical
cryptographic component.

This does not make the entire certificate quantum-resistant. The
primary certification key and signing subkey still use elliptic-curve
algorithms. The post-quantum component applies to the encryption
subkey.

### Software compatibility

This certificate uses algorithms that are not yet supported by all
OpenPGP implementations. In particular, the hybrid encryption subkey
requires software with support for the relevant Kyber and Brainpool
algorithms.

I generated and tested the certificate using:

- GnuPG 2.5.24
- libgcrypt 1.12.4

These are the versions used for my setup, not a statement of minimum
requirements. Other versions and implementations may not recognize
or support every algorithm in the certificate.

Some public keyservers may also be unable to store or redistribute
the complete certificate. For reliable access, use the certificate
published directly on this website.

## Verifying the certificate

Download the public certificate:

```sh
curl -fsSLO https://twoladsandacat.com/keys/igor-anikeev.asc
```

Display its primary and subkey fingerprints:

```sh
gpg --show-keys --with-fingerprint --with-subkey-fingerprint igor-anikeev.asc
```

Compare the primary fingerprint with the one published on this page.
Make sure the entire fingerprint matches. Do not rely on the filename
or download location alone.

Once you have verified the fingerprint, import the certificate:

```sh
gpg --import igor-anikeev.asc
```

You can inspect the imported certificate later with:

```sh
gpg --list-keys --fingerprint 0EBBF30806E4FCAF47BA6CE7D42566F8C15E7FDA
```

## Verifying Git signatures

I use the Ed25519 signing subkey for Git commit and annotated-tag
signatures.

To verify the latest commit:

```sh
git verify-commit HEAD
```

To verify an annotated tag:

```sh
git verify-tag <tag>
```

A successful cryptographic verification establishes that the signed
object was signed using the corresponding private signing key and
has not been modified since signing.

It does not, by itself, establish the identity of the signer. You
should independently verify that the signing key belongs to me by
checking the primary fingerprint published above.

## Certificate distribution

This website is the canonical distribution point for my complete
public OpenPGP certificate:

[https://twoladsandacat.com/keys/igor-anikeev.asc](https://twoladsandacat.com/keys/igor-anikeev.asc)

The certificate is published in ASCII-armored form. It contains the
public primary key, its subkeys, and associated identity information.

The private keys and recovery material are not published.

</main>
