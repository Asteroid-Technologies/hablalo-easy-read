export function setFavicon(href: string, doc: Document = document): HTMLLinkElement {
  const link =
    doc.head.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? doc.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  link.href = href;
  if (!link.isConnected) doc.head.append(link);
  return link;
}
