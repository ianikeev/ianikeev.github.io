import { spawnSync } from 'node:child_process';
import {
    copyFileSync,
    cpSync,
    existsSync,
        mkdirSync,
        readFileSync,
        readdirSync,
        renameSync,
        rmSync,
        writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const docs = join(root, 'docs');
const build = join(docs, 'build');
const sources = join(build, 'sources');

const infoOutput = join(build, 'niori.info');

const pdfScript = join(root, 'scripts', 'texi2styledpdf.sh');
const legacyNioriHtml = join(build, 'niori.html');
const legacyNioriInclude = join(root, '_source', '_includes', 'niori-manual.html');

const downloads = join(root, '_source', 'assets', 'downloads', 'documentation');

const repositories = {
        niori: {
                repository: 'ianikeev/niori.el',
                texinfoFile: 'niori.texi',
                sourceDirectory: join(sources, 'niori'),
        },
        nioriPdf: {
                repository: 'ianikeev/niori-pdf',
                texinfoFile: 'docs/niori-pdf.texi',
                sourceDirectory: join(sources, 'niori-pdf'),
        },
};

const texinfoManuals = {
        niori: {
                ...repositories.niori,
                buildDirectory: join(build, 'niori', 'html'),
                pagesDirectory: join(root, '_source', 'documentation', 'niori'),
                permalink: '/documentation/niori/',
                title: 'Niori',
                description: 'Documentation for the Niori medical information manager.',
                titleSuffix: /\s*\(Niori Manual\)$/,
        },
        nioriPdf: {
                ...repositories.nioriPdf,
                buildDirectory: join(build, 'niori-pdf', 'html'),
                pagesDirectory: join(root, '_source', 'documentation', 'niori-pdf'),
                permalink: '/documentation/niori-pdf/',
                title: 'niori-pdf',
                description: 'Documentation for niori-pdf, PDF generation in pure Emacs Lisp.',
                titleSuffix: /\s*\(niori-pdf:.*$/,
        },
	        nioriPdfUserGuide: {
                ...repositories.nioriPdf,
                texinfoFile: 'docs/niori-pdf-user-guide.texi',
                buildDirectory: join(build, 'niori-pdf-user-guide', 'html'),
                assetDirectories: [
                    join(repositories.nioriPdf.sourceDirectory, 'docs', 'niori-pdf-user-guide-images'),
                ],
                pagesDirectory: join(
                        root,
                        '_source',
                        'documentation',
                        'niori-pdf',
                        'user-guide',
                ),
                permalink: '/documentation/niori-pdf/user-guide/',
                title: 'niori-pdf User Guide',
                description: 'User guide for niori-pdf, PDF generation in pure Emacs Lisp.',
                titleSuffix: /\s*\(niori-pdf.*$/,
        },
};

function runCommand(command, args, options = {}) {
        const result = spawnSync(command, args, {
                encoding: 'utf8',
                maxBuffer: 16 * 1024 * 1024,
                ...options,
        });

        if (result.error) {
                throw result.error;
        }

        if (result.status !== 0) {
                throw new Error(
                        `${command} failed:\n${result.stderr || result.stdout}`,
                );
        }

        return result;
}

function getLatestRelease(repository) {
    const result = runCommand('gh', [
        'release',
        'view',
        '--repo',
        repository,
        '--json',
        'tagName,name,url,assets',
    ]);

    const release = JSON.parse(result.stdout);

    if (
        !release.tagName ||
            !release.url ||
            !Array.isArray(release.assets)
    ) {
        throw new Error(
            `Incomplete release metadata returned for ${repository}.`,
        );
    }

    console.log(`${repository}: latest release ${release.tagName}`);

    return release;
}

function downloadReleaseSource(manual) {
        const {
                repository,
                sourceDirectory,
                texinfoFile,
        } = manual;

    const release = getLatestRelease(repository);
    const tag = release.tagName;

    manual.release = release;
    const archive = join(build, `${repository.split('/')[1]}-${tag}.tar.gz`);
    const stagingDirectory = `${sourceDirectory}.tmp`;

    const archiveUrl =
          `https://codeload.github.com/${repository}/tar.gz/refs/tags/${encodeURIComponent(tag)}`;

    rmSync(archive, { force: true });
    rmSync(stagingDirectory, { recursive: true, force: true });
    mkdirSync(stagingDirectory, { recursive: true });

    console.log(`Downloading ${repository} ${tag}...`);

    runCommand('curl', [
        '--fail',
        '--location',
        '--retry',
        '3',
        '--output',
        archive,
        archiveUrl,
    ]);

    console.log(`Extracting ${repository}...`);

    runCommand('tar', [
        '-xzf',
        archive,
        '--strip-components=1',
        '-C',
        stagingDirectory,
    ]);

    const texinfoSource = join(stagingDirectory, texinfoFile);

    if (!existsSync(texinfoSource)) {
        throw new Error(
            `${repository} ${tag} archive does not contain ${texinfoFile}.`,
        );
    }

    rmSync(sourceDirectory, { recursive: true, force: true });
        renameSync(stagingDirectory, sourceDirectory);
        rmSync(archive, { force: true });

        manual.tag = tag;
        manual.source = join(sourceDirectory, texinfoFile);
	manual.workingDirectory = dirname(manual.source);

        console.log(`Prepared ${repository} ${tag}: ${manual.source}`);
}

function runMakeinfo(args, format, workingDirectory) {
        const result = spawnSync('makeinfo', args, {
                cwd: workingDirectory,
                encoding: 'utf8',
                maxBuffer: 16 * 1024 * 1024,
        });

        if (result.error) {
                throw result.error;
        }

        if (result.status !== 0) {
                throw new Error(
                        `${format} generation failed:\n${result.stderr || result.stdout}`,
                );
        }

        if (result.stderr.trim()) {
                process.stderr.write(result.stderr);
        }
}

function runPdfScript(sourceFile, workingDirectory, outputFile, manualName) {
        const result = spawnSync(pdfScript, [sourceFile], {
                cwd: workingDirectory,
                encoding: 'utf8',
                maxBuffer: 16 * 1024 * 1024,
        });

        if (result.error) {
                throw result.error;
        }

        if (result.stdout) {
                process.stdout.write(result.stdout);
        }

        if (result.stderr) {
                process.stderr.write(result.stderr);
        }

        if (result.status !== 0) {
                throw new Error(`${manualName} PDF generation failed.`);
        }

        if (!existsSync(outputFile)) {
                throw new Error(
                        `PDF script completed but did not produce ${outputFile}`,
                );
        }
}

function copyHtmlAssets(sourceDirectory, destinationDirectory) {
        for (const entry of readdirSync(sourceDirectory, {
                withFileTypes: true,
        })) {
                const sourcePath = join(sourceDirectory, entry.name);
                const destinationPath = join(destinationDirectory, entry.name);

                if (entry.isDirectory()) {
                        mkdirSync(destinationPath, { recursive: true });
                        copyHtmlAssets(sourcePath, destinationPath);
                } else if (entry.isFile() && !/\.html?$/i.test(entry.name)) {
                        copyFileSync(sourcePath, destinationPath);
                }
        }
}

function generateTexinfoHtmlPages(manual) {
        const {
                buildDirectory,
                pagesDirectory,
                source,
                sourceDirectory,
        } = manual;

        rmSync(buildDirectory, { recursive: true, force: true });
        mkdirSync(buildDirectory, { recursive: true });

        runMakeinfo(
                [
                        '--html',
                        '--split=chapter',
                        `--output=${buildDirectory}/`,
                        source,
                ],
                `${manual.title} HTML`,
                manual.workingDirectory,
        );

        const htmlFiles = readdirSync(buildDirectory)
                .filter((filename) => filename.endsWith('.html'))
                .sort((a, b) => a.localeCompare(b));

        if (!htmlFiles.includes('index.html')) {
                throw new Error(
                        `${manual.title} HTML generation did not produce index.html.`,
                );
        }

        rmSync(pagesDirectory, { recursive: true, force: true });
        mkdirSync(pagesDirectory, { recursive: true });

        for (const filename of htmlFiles) {
                const html = readFileSync(join(buildDirectory, filename), 'utf8');
                const title = html.match(/<title>(.*?)<\/title>/s)?.[1];
                const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1];

                if (!title || !body) {
                        throw new Error(
                                `Could not extract title or body from ${manual.title} HTML file ${filename}.`,
                        );
                }

                const pageTitle = filename === 'index.html'
                        ? manual.title
                        : title.replace(manual.titleSuffix, '');

                const permalink = filename === 'index.html'
                        ? manual.permalink
                        : `${manual.permalink}${filename}`;

                const page = [
                        '---',
                        `title: ${JSON.stringify(pageTitle)}`,
                        `description: ${JSON.stringify(manual.description)}`,
                        'layout: base.html',
                        `permalink: ${permalink}`,
                        '---',
                        '',
                        '<main class="grid">',
                        '    <article class="line-length-lg texinfo-manual">',
                        body.trim(),
                        '    </article>',
                        '</main>',
                        '',
                ].join('\n');

                writeFileSync(join(pagesDirectory, filename), page, 'utf8');
        }

        // Preserve images, stylesheets, and other resources referenced by
        // the generated HTML pages.
    copyHtmlAssets(buildDirectory, pagesDirectory);

    for (const assetDirectory of manual.assetDirectories ?? []) {
        if (existsSync(assetDirectory)) {
            cpSync(
                assetDirectory,
                join(pagesDirectory, basename(assetDirectory)),
                { recursive: true },
            );
        }
    }

    console.log(
                `Generated ${htmlFiles.length} ${manual.title} Eleventy HTML pages.`,
        );
}

function buildManualPdf(manual, destinationFile) {
        const outputFile = join(
                manual.workingDirectory,
                `${manual.texinfoFile.split('/').at(-1).replace(/\.texi$/, '')}.pdf`,
        );

        runPdfScript(
                manual.source,
                manual.workingDirectory,
                outputFile,
                manual.title,
        );

        mkdirSync(dirname(destinationFile), { recursive: true });
        copyFileSync(outputFile, destinationFile);

        console.log(`Copied ${manual.title} PDF to ${destinationFile}`);
}

function copyPdfTree(sourceDirectory, destinationDirectory) {
        if (!existsSync(sourceDirectory)) {
                return;
        }

        mkdirSync(destinationDirectory, { recursive: true });

        for (const entry of readdirSync(sourceDirectory, {
                withFileTypes: true,
        })) {
                const sourcePath = join(sourceDirectory, entry.name);
                const destinationPath = join(destinationDirectory, entry.name);

                if (entry.isDirectory()) {
                        copyPdfTree(sourcePath, destinationPath);
                } else if (entry.isFile() && /\.pdf$/i.test(entry.name)) {
                        copyFileSync(sourcePath, destinationPath);
                }
        }
}

function escapeHtml(value) {
        return value
                .replaceAll('&', '&amp;')
                .replaceAll('<', '&lt;')
                .replaceAll('>', '&gt;')
                .replaceAll('"', '&quot;')
                .replaceAll("'", '&#39;');
}

function collectPdfFiles(directory, relative = '') {
        if (!existsSync(directory)) {
                return [];
        }

        const files = [];

        for (const entry of readdirSync(directory, {
                withFileTypes: true,
        })) {
                const relativePath = join(relative, entry.name);
                const fullPath = join(directory, entry.name);

                if (entry.isDirectory()) {
                        files.push(...collectPdfFiles(fullPath, relativePath));
                } else if (entry.isFile() && /\.pdf$/i.test(entry.name)) {
                        files.push(relativePath);
                }
        }

        return files.sort((a, b) => a.localeCompare(b));
}

function generateOtherDocumentsInclude() {
        const sourceDirectory = join(docs, 'pdf');
        const includeDirectory = join(root, '_source', '_includes');
        const includeFile = join(includeDirectory, 'other-documents.html');

        mkdirSync(includeDirectory, { recursive: true });

        const files = collectPdfFiles(sourceDirectory);

        let output;

        if (files.length === 0) {
                output = '<p>No additional documents are currently available.</p>\n';
        } else {
                output = '<ul>\n';

                for (const file of files) {
                        const urlPath = file
                                .split(/[\\/]/)
                                .map(encodeURIComponent)
                                .join('/');

                        output += `  <li><a href="/assets/downloads/documentation/pdf/${urlPath}">${escapeHtml(file)}</a></li>\n`;
                }

                output += '</ul>\n';
        }

        writeFileSync(includeFile, output, 'utf8');
}

function generateLatestReleasesInclude() {
    const includeDirectory = join(root, '_source', '_includes');

    const releases = [
        {
            title: 'Niori',
            manual: texinfoManuals.niori,
            includeFile: 'latest-niori-release.html',
            assets: [
                ['Standalone archive (tar.gz)', /^niori-.*-standalone\.tar\.gz$/],
                ['Standalone archive (zip)', /^niori-.*-standalone\.zip$/],
                ['Source archive', /^niori-(?!.*-standalone).*\.tar\.gz$/],
                ['Checksums', /^SHA256SUMS$/],
                ['Checksum signature', /^SHA256SUMS\.asc$/],
            ],
        },
        {
            title: 'niori-pdf',
            manual: texinfoManuals.nioriPdf,
            includeFile: 'latest-niori-pdf-release.html',
            assets: [
                ['Source archive', /^niori-pdf-.*\.tar\.gz$/],
                ['Checksums', /^SHA256SUMS$/],
                ['Checksum signature', /^SHA256SUMS\.asc$/],
            ],
        },
    ];

    mkdirSync(includeDirectory, { recursive: true });
    rmSync(join(includeDirectory, 'latest-releases.html'), {
        force: true,
    });

    for (const item of releases) {
        const release = item.manual.release;

        if (!release) {
            throw new Error(
                `Release metadata is missing for ${item.manual.repository}.`,
            );
        }

        let output = '';

        output += `<h3>${escapeHtml(item.title)} ${escapeHtml(release.tagName)}</h3>\n`;
        output += `<p><a href="${escapeHtml(release.url)}">Release notes and details</a> · `;
        output += `<a href="https://github.com/${item.manual.repository}/releases">All releases</a></p>\n`;
        output += '<ul>\n';

        for (const [label, pattern] of item.assets) {
            const asset = release.assets.find(({ name }) =>
                                             pattern.test(name),
            );

            if (!asset || !asset.url) {
                throw new Error(
                    `Required release asset "${label}" is missing from ${item.manual.repository} ${release.tagName}.`,
                );
            }

            output += `  <li><a href="${escapeHtml(asset.url)}">${escapeHtml(label)} (${escapeHtml(asset.name)})</a></li>\n`;
        }

        output += '</ul>\n';

        writeFileSync(
            join(includeDirectory, item.includeFile),
            output,
            'utf8',
        );
    }
}

function buildNiori() {
        const manual = texinfoManuals.niori;

        generateTexinfoHtmlPages(manual);

        runMakeinfo(
                [
                        '--info',
                        '--no-split',
                        `--output=${infoOutput}`,
                        manual.source,
                ],
                'Niori Info',
                manual.workingDirectory,
        );

        buildManualPdf(
                manual,
                join(downloads, 'niori', 'niori-manual.pdf'),
        );

        const cheatSheet = join(docs, 'niori-cheat-sheet.pdf');

        if (existsSync(cheatSheet)) {
                copyFileSync(
                        cheatSheet,
                        join(downloads, 'niori', 'niori-cheat-sheet.pdf'),
                );
        } else {
                console.warn(`Cheat sheet not found: ${cheatSheet}`);
        }
}

function buildNioriPdf() {
        const manual = texinfoManuals.nioriPdf;
        const userGuide = texinfoManuals.nioriPdfUserGuide;

        // Reference manual: HTML and PDF.
        generateTexinfoHtmlPages(manual);

        buildManualPdf(
                manual,
                join(downloads, 'niori-pdf', 'niori-pdf-manual.pdf'),
        );

        // User guide: HTML and PDF.
        generateTexinfoHtmlPages(userGuide);

        buildManualPdf(
                userGuide,
                join(downloads, 'niori-pdf', 'niori-pdf-user-guide.pdf'),
        );
}

function main() {
        mkdirSync(build, { recursive: true });
        mkdirSync(sources, { recursive: true });

        rmSync(legacyNioriHtml, { force: true });
        rmSync(legacyNioriInclude, { force: true });

	    // Resolve and download both releases before starting the builds.
    downloadReleaseSource(texinfoManuals.niori);
    downloadReleaseSource(texinfoManuals.nioriPdf);

    generateLatestReleasesInclude();

    // The user guide belongs to the same niori-pdf release archive.
        // Reuse its extracted source tree rather than downloading it again.
        texinfoManuals.nioriPdfUserGuide.tag =
                texinfoManuals.nioriPdf.tag;

        texinfoManuals.nioriPdfUserGuide.source = join(
                texinfoManuals.nioriPdfUserGuide.sourceDirectory,
                texinfoManuals.nioriPdfUserGuide.texinfoFile,
        );

        texinfoManuals.nioriPdfUserGuide.workingDirectory = dirname(
                texinfoManuals.nioriPdfUserGuide.source,
        );

        generateOtherDocumentsInclude();

        buildNiori();
        buildNioriPdf();

        copyPdfTree(
                join(docs, 'pdf'),
                join(downloads, 'pdf'),
        );

        console.log(
                `Generated Niori ${texinfoManuals.niori.tag} and niori-pdf ${texinfoManuals.nioriPdf.tag} documentation.`,
        );
}

main();
