import { Upload } from 'lucide-react';
import type { EditorTab } from '../types/editor';

interface HeaderProps {
  activeTab: EditorTab;
  onSelectTab: (tab: EditorTab) => void;
  onQuickUploadClick: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  onQuickUploadClick,
}: HeaderProps) {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#editor"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Sarkari Photo Studio
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#editor"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('photo');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
              activeTab === 'photo'
                ? 'text-blue-700 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Photo Maker
          </a>
          <a
            href="#editor"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('signature');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
              activeTab === 'signature'
                ? 'text-blue-700 underline underline-offset-8 decoration-2'
                : ''
            }`}
          >
            Signature Cleaner
          </a>
          <a
            href="#exam-guide"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            Exam Specs
          </a>
          <a
            href="#faq"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
          >
            FAQ
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickUploadClick}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{activeTab === 'photo' ? 'Upload Photo' : 'Upload Signature'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
