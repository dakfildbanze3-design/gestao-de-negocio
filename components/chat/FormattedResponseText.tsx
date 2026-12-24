'use client';

import React, { useState } from 'react';
import {
  Copy,
  Check,
  ChevronRight,
  Package,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react';
import { ViewTab } from '@/types/business';

interface FormattedResponseTextProps {
  text: string;
  isDarkMode: boolean;
  timestamp?: string;
  onNavigateToProduct?: (productId: string) => void;
  onNavigateToTab?: (tab: ViewTab) => void;
}

export const FormattedResponseText: React.FC<FormattedResponseTextProps> = ({
  text,
  isDarkMode,
  timestamp,
  onNavigateToProduct,
  onNavigateToTab,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lines = text.split('\n');

  const renderInlineContent = (content: string) => {
    const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
    const parts = content.split(tokenRegex);

    return parts.map((part, idx) => {
      if (!part) return null;

      if (part.startsWith('**') && part.endsWith('**')) {
        const inner = part.slice(2, -2);
        return (
          <strong
            key={idx}
            className={`font-black ${isDarkMode ? 'text-white' : 'text-gray-900'}`}
          >
            {inner}
          </strong>
        );
      }

      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const label = linkMatch[1];
        const target = linkMatch[2].trim();

        if (target.startsWith('product:') || target.startsWith('#product/')) {
          const prodId = target.replace(/^(product:|#product\/)/, '').trim();
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onNavigateToProduct?.(prodId);
              }}
              className="inline-flex items-center gap-1.5 my-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/70 dark:hover:bg-blue-900/80 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-bold text-sm sm:text-base transition-colors pressable shadow-xs cursor-pointer group/btn"
              title={`Ver detalhes de ${label}`}
            >
              <Package className="w-4 h-4 text-blue-600 dark:text-blue-400 group-hover/btn:scale-110 transition-transform" />
              <span className="underline decoration-blue-300 dark:decoration-blue-600 underline-offset-2">
                {label}
              </span>
              <ArrowUpRight className="w-4 h-4 opacity-70 group-hover/btn:opacity-100 group-hover/btn:translate-x-0.5 transition-transform" />
            </button>
          );
        }

        if (target.startsWith('tab:')) {
          const tabName = target.replace(/^tab:/, '').trim() as ViewTab;
          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onNavigateToTab?.(tabName);
              }}
              className="inline-flex items-center gap-1.5 my-1 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-800 dark:text-gray-200 font-bold text-xs sm:text-sm transition-colors pressable cursor-pointer"
            >
              <span>{label}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          );
        }

        return (
          <a
            key={idx}
            href={target}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 underline font-bold hover:opacity-80 transition-opacity"
          >
            <span>{label}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        );
      }

      return part;
    });
  };

  return (
    <div className="relative group/msg w-full flex flex-col gap-2">
      <div className="flex flex-col gap-3 text-xl sm:text-2xl leading-relaxed text-gray-800 dark:text-gray-200 font-medium">
        {lines.map((line, lineIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;

          const isBullet =
            trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ');

          if (isBullet) {
            const bulletContent = trimmed.replace(/^[•\-*]\s*/, '');
            return (
              <div key={lineIdx} className="flex items-start gap-3 py-1 transition-colors">
                <div className="mt-3 shrink-0 w-2.5 h-2.5 rounded-full bg-gray-400 dark:bg-gray-500" />
                <div className="flex-1 text-xl sm:text-2xl leading-relaxed">
                  {renderInlineContent(bulletContent)}
                </div>
              </div>
            );
          }

          if (
            trimmed.startsWith('#') ||
            (trimmed.startsWith('**') && trimmed.endsWith('**') && trimmed.length < 60)
          ) {
            const headerText = trimmed.replace(/^#+\s*/, '').replace(/^\*\*/, '').replace(/\*\*$/, '');
            return (
              <h4
                key={lineIdx}
                className={`text-2xl sm:text-3xl font-black tracking-tight mt-2 flex items-center gap-2 ${
                  isDarkMode ? 'text-white' : 'text-gray-900'
                }`}
              >
                {headerText}
              </h4>
            );
          }

          return (
            <p key={lineIdx} className="text-xl sm:text-2xl leading-relaxed">
              {renderInlineContent(trimmed)}
            </p>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-gray-400 dark:text-gray-500 pt-1">
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white transition-colors p-1"
          title="Copiar resposta"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-500" />
              <span className="text-emerald-500 font-bold text-xs">Copiado</span>
            </>
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>
        {timestamp && (
          <span className="text-xs font-medium text-gray-400 dark:text-gray-500">{timestamp}</span>
        )}
      </div>
    </div>
  );
};
