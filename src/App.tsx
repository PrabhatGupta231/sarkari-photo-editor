import { useRef, useState } from 'react';
import { Camera, PenTool } from 'lucide-react';
import { AdSlot } from './components/AdSlot';
import { ExamSpecsFooter } from './components/ExamSpecsFooter';
import { Header } from './components/Header';
import { PassportPhotoTab, type EditorTabHandle } from './components/PassportPhotoTab';
import { SignatureCleanerTab } from './components/SignatureCleanerTab';
import type { EditorTab } from './types/editor';

function getInitialTabFromUrl(): EditorTab {
  if (typeof window === 'undefined') return 'photo';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const toolParam = params.get('tool')?.toLowerCase();

  if (path.includes('signature') || toolParam === 'signature') {
    return 'signature';
  }
  return 'photo';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<EditorTab>(getInitialTabFromUrl);
  const photoTabRef = useRef<EditorTabHandle>(null);
  const signatureTabRef = useRef<EditorTabHandle>(null);

  const handleQuickUpload = () => {
    if (activeTab === 'photo') {
      photoTabRef.current?.openFilePicker();
    } else {
      signatureTabRef.current?.openFilePicker();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top 3-Zone Navigation Bar */}
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickUploadClick={handleQuickUpload}
      />

      <main className="flex-1 py-5 sm:py-6 space-y-6">
        {/* Top AdSense Placeholder Slot */}
        <AdSlot position="top" />

        {/* Compact Title & Primary Mode Tabs */}
        <section id="editor" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
                Sarkari Form Photo &amp; Signature Editor
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                पासपोर्ट फोटो (नाम व दिनांक सहित) और हस्ताक्षर क्लीनर · SSC, UPSC, Railway, UP Police, UPSSSC &amp; IBPS · 100% Local Browser Tool
              </p>
            </div>

            {/* Interactive Two-Tab Segmented Switcher */}
            <div
              role="tablist"
              aria-label="Editor tools"
              className="grid grid-cols-2 sm:inline-flex p-1 bg-slate-200/80 rounded-xl shrink-0"
            >
              <button
                type="button"
                role="tab"
                id="tab-photo"
                aria-selected={activeTab === 'photo'}
                aria-controls="panel-photo"
                onClick={() => setActiveTab('photo')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'photo'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Passport Photo · फोटो</span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-signature"
                aria-selected={activeTab === 'signature'}
                aria-controls="panel-signature"
                onClick={() => setActiveTab('signature')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'signature'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <PenTool className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Signature · हस्ताक्षर</span>
              </button>
            </div>
          </div>

          {/* Keep both tab instances mounted with CSS visibility so switching tabs preserves user's uploaded photo and signature */}
          <div
            role="tabpanel"
            id="panel-photo"
            aria-labelledby="tab-photo"
            className={activeTab === 'photo' ? 'block' : 'hidden'}
          >
            <PassportPhotoTab ref={photoTabRef} />
          </div>

          <div
            role="tabpanel"
            id="panel-signature"
            aria-labelledby="tab-signature"
            className={activeTab === 'signature' ? 'block' : 'hidden'}
          >
            <SignatureCleanerTab ref={signatureTabRef} />
          </div>
        </section>

        {/* Bottom AdSense Placeholder Slot */}
        <div className="pt-2">
          <AdSlot position="bottom" />
        </div>

        {/* Exam Reference Table & Privacy Guarantee */}
        <ExamSpecsFooter />
      </main>
    </div>
  );
}
