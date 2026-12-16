import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarkupPortRuntime } from "@/components/MarkupPortRuntime";
import { decodeEntities, listRouteSlugs, loadRoute, slugArrToKey } from "@/lib/routes";

export const dynamicParams = false;

// ISR: pages are prerendered, then revalidated at most once per hour.
export const revalidate = 3600;

type Params = { slug?: string[] };

export function generateStaticParams(): Params[] {
  return listRouteSlugs().map((slug) =>
    slug === "index" ? { slug: [] } : { slug: slug.split("__") },
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const route = loadRoute(slugArrToKey(slug));
  if (!route) return {};
  const title = decodeEntities(route.title || "");
  const description = decodeEntities(route.description || "");
  const md: Metadata = { title, description };
  if (route.ogImage) {
    md.openGraph = { title, description, images: [route.ogImage] };
    md.twitter = { title, description, images: [route.ogImage] };
  }
  return md;
}

export default async function Page({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const route = loadRoute(slugArrToKey(slug));
  if (!route) notFound();

  return (
    <>
      <div
        style={{ display: "contents" }}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: route.bodyHTML }}
      />
      <MarkupPortRuntime
        externalScripts={route.externalScripts}
        inlineScripts={route.deferredInline}
        preInline={route.preInline}
        prePaint={route.prePaint}
        inlineScriptTarget={route.inlineScriptTarget}
      />
    </>
  );
}
