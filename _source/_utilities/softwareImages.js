/* ----------------------------------------------------------------------------
Discovers software screenshots and generates WebP thumbnails.
---------------------------------------------------------------------------- */

import { readdir } from 'node:fs/promises';
import path from 'node:path';
import eleventyImage from '@11ty/eleventy-img';

const sourceRoot = '_source/assets/images/software';
const outputRoot = './_public/assets/images/software';
const cache = new Map();

const supportedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);

async function discover(project) {
	if (!/^[a-z0-9-]+$/.test(project)) {
		throw new Error(`Invalid software project name: ${project}`);
	}

	const projectDirectory = path.join(sourceRoot, project);
	const files = await readdir(projectDirectory, { withFileTypes: true });

	return files
		.filter((file) => {
			const extension = path.extname(file.name).toLowerCase();
			const basename = path.basename(file.name, extension);

			return (
				file.isFile() &&
				supportedExtensions.has(extension) &&
				!basename.endsWith('-thumb')
			);
		})
		.map((file) => file.name)
		.sort((a, b) => a.localeCompare(b));
}

async function processImage(project, filename) {
	const sourcePath = path.join(sourceRoot, project, filename);

	const stats = await eleventyImage(sourcePath, {
		statsOnly: true,
	});

	const originalImage = stats.webp[0];
	const scale = Math.min(
		360 / originalImage.width,
		360 / originalImage.height,
		1,
	);
	const width = Math.round(originalImage.width * scale);

	const metadata = await eleventyImage(sourcePath, {
		widths: [width],
		formats: ['webp'],
		outputDir: path.join(outputRoot, project),
		urlPath: `/assets/images/software/${project}/`,
		sharpWebpOptions: { quality: 75 },
	});

	const thumbnail = metadata.webp[0];

	return {
		filename,
		original: `/assets/images/software/${project}/${filename}`,
		thumbnail: thumbnail.url,
		width: thumbnail.width,
		height: thumbnail.height,
		alt: `${project} screenshot: ${path.basename(filename, path.extname(filename))}`,
	};
}

export default function getSoftwareImages(project) {
	if (!cache.has(project)) {
		cache.set(
			project,
			(async () => {
				const filenames = await discover(project);

				return Promise.all(
					filenames.map((filename) => processImage(project, filename)),
				);
			})(),
		);
	}

	return cache.get(project);
}
