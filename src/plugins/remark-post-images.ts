import { dirname, relative, resolve, sep } from "node:path";
import type { Root } from "mdast";
import type {} from "mdast-util-to-hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

export const remarkPostImages: Plugin<[], Root> = () => (tree, file) => {
	let first = true;
	visit(tree, "image", (node) => {
		if (!/^\/images\/[^/]+\.(?:jpe?g|png|webp)$/i.test(node.url)) return;

		// Give Astro a file import while keeping the original public URL available.
		const image = resolve("public", node.url.slice(1));
		node.url = relative(dirname(file.path), image).split(sep).join("/");
		node.data ??= {};
		// Astro consumes these transform options before the HTML is serialized.
		node.data.hProperties ??= {};
		Object.assign(node.data.hProperties, {
			format: "webp",
			quality: 80,
			width: 704,
			widths: [400, 704, 1080, 1408],
			// The desktop sidebar uses part of the 44rem content column.
			sizes:
				"(min-width: 64rem) 33.5rem, (min-width: 48rem) 44rem, (min-width: 40rem) calc(100vw - 4rem), calc(100vw - 2rem)",
			loading: first ? "eager" : "lazy",
		});
		first = false;
	});
};
