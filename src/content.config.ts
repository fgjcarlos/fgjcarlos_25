import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { LAYER_IDS } from "./config/layers";

const projects = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      publishDate: z.coerce.date(),
      tags: z.array(z.string()),
      image: image().optional(),
      github: z.string().url().optional(),
      demo: z.string().url().optional(),
      status: z.enum(["alpha", "beta", "stable"]).optional(),
      // Architecture layers the project covers, from the field to the screen.
      layers: z.array(z.enum(LAYER_IDS)).default([]),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
    }),
});

export const collections = { projects };
