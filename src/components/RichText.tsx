import { Fragment, type ReactElement, type ReactNode } from 'react';
import { parseRichText } from '../config/richText';

const ALLOWED_TAGS = ['p', 'ul', 'ol', 'li', 'strong', 'em'] as const;

/** Rebuilds only the allowed tags, without attributes, so stored HTML is never injected. */
function renderNode(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  const name = node.nodeName.toLowerCase();
  if (name === 'br') return <br key={key} />;
  if (node.nodeType !== Node.ELEMENT_NODE || name === 'script' || name === 'style') return null;

  const children = [...node.childNodes].map(renderNode);
  const Tag = ALLOWED_TAGS.find((tag) => tag === name);
  return Tag ? <Tag key={key}>{children}</Tag> : <Fragment key={key}>{children}</Fragment>;
}

interface RichTextProps {
  value: string;
  className: string;
}

export default function RichText({ value, className }: RichTextProps): ReactElement {
  return (
    <div className={`a4-rich-text ${className}`}>
      {[...parseRichText(value).childNodes].map(renderNode)}
    </div>
  );
}
