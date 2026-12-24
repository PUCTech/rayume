import { isValidElement, type ReactNode } from "react";
import type { Article } from "./content";
import { Checklist } from "./parts";

export type Check = { id: string; items: number };

function inside(node: ReactNode): Check[] {
  if (Array.isArray(node)) return node.flatMap(inside);
  if (!isValidElement<{ id: string; items: unknown[]; children?: ReactNode }>(node)) return [];
  return node.type === Checklist ? [{ id: node.props.id, items: node.props.items.length }] : inside(node.props.children);
}

export const checks = (article: Article) => article.sections.flatMap((s) => inside(s.body));
