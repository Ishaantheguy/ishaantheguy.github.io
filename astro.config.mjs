// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from "astro-icon";
import { defineConfig, fontProviders } from 'astro/config';
import { referencing } from './remark_plugins/remark_reference.mjx';

// https://astro.build/config
export default defineConfig({
	site: 'https://ishaantheguy.in', 
	integrations: [mdx(), sitemap(), icon()],
	markdown : {
		remarkPlugins: [referencing],
	},
	fonts: [
		{
			provider: fontProviders.local(),
			name: 'Atkinson',
			cssVariable: '--font-atkinson',
			fallbacks: ['sans-serif'],
			options: {
				variants: [
					{
						src: ['./src/assets/fonts/atkinson-regular.woff'],
						weight: 400,
						style: 'normal',
						display: 'swap',
					},
					{
						src: ['./src/assets/fonts/atkinson-bold.woff'],
						weight: 700,
						style: 'normal',
						display: 'swap',
					},
				],
			},
		},
	],
});
