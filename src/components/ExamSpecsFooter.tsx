import { useState } from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { EXAM_GUIDE_ROWS } from '../data/presets';
import { FAQ_ITEMS, HOW_TO_STEPS } from '../data/seoContent';

export function ExamSpecsFooter() {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
      {/* 1. Quick Exam Specs Table */}
      <section
        id="exam-guide"
        aria-labelledby="exam-guide-heading"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="mb-4">
          <h2 id="exam-guide-heading" className="text-base sm:text-lg font-bold text-slate-900">
            Sarkari Exam Photo &amp; Signature Size Chart
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            प्रमुख सरकारी परीक्षाओं (SSC, UPSC, Railway/RRB, UP Police/UPSSSC, IBPS) के लिए फोटो व हस्ताक्षर के मानक आकार
          </p>
        </div>

        <div className="overflow-x-auto -mx-5 sm:mx-0">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-5 sm:px-3">Exam · परीक्षा</th>
                <th className="py-2.5 px-3">Photo Size</th>
                <th className="py-2.5 px-3">Photo KB Limit</th>
                <th className="py-2.5 px-3">Signature Size</th>
                <th className="py-2.5 px-3">Signature KB</th>
                <th className="py-2.5 px-5 sm:px-3">Name &amp; DOP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {EXAM_GUIDE_ROWS.map((row) => (
                <tr key={row.exam} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 sm:px-3">
                    <p className="font-semibold text-slate-900">{row.exam}</p>
                    <p className="text-xs text-slate-500">{row.examHi}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                    {row.photoDim}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                    {row.photoSize}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                    {row.sigDim}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                    {row.sigSize}
                  </td>
                  <td className="py-3 px-5 sm:px-3 text-xs text-slate-700">
                    {row.dopRequired}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Short How-to-Use Steps */}
      <section
        id="how-to-use"
        aria-labelledby="how-to-use-heading"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="mb-5">
          <h2 id="how-to-use-heading" className="text-base sm:text-lg font-bold text-slate-900">
            How to Resize Photo &amp; Clean Signature in 3 Steps
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            3 आसान चरणों में सरकारी फॉर्म के लिए फोटो और हस्ताक्षर तैयार करें
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_TO_STEPS.map((step) => (
            <li
              key={step.stepNumber}
              className="pt-4 border-t border-slate-200 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-slate-900">
                <span className="font-mono text-blue-700 mr-1.5">{step.stepNumber}.</span>
                {step.titleEn}
              </h3>
              <p className="text-xs font-medium text-slate-700">{step.titleHi}</p>
              <p className="text-xs text-slate-600 leading-relaxed pt-1">
                {step.descriptionEn}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                {step.descriptionHi}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. FAQ Accordion (verbatim alignment with FAQPage JSON-LD) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6"
      >
        <div className="mb-4">
          <h2 id="faq-heading" className="text-base sm:text-lg font-bold text-slate-900">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            अक्सर पूछे जाने वाले सवाल — प्राइवेसी, नाम व तारीख (DOP), और सिग्नेचर बैकग्राउंड क्लीनिंग
          </p>
        </div>

        <div className="divide-y divide-slate-200 border-t border-slate-200">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openFaqId === item.id;
            return (
              <div key={item.id} className="py-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    id={`faq-trigger-${item.id}`}
                    onClick={() => toggleFaq(item.id)}
                    className="w-full py-3.5 min-h-[44px] flex items-center justify-between gap-4 text-left hover:text-blue-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    <span>
                      <span className="block">{item.questionEn}</span>
                      <span className="block text-xs font-normal text-slate-500 mt-0.5">
                        {item.questionHi}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-blue-700' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={`faq-panel-${item.id}`}
                  role="region"
                  aria-labelledby={`faq-trigger-${item.id}`}
                  hidden={!isOpen}
                  className="pb-4 pr-6 space-y-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed"
                >
                  <p>{item.answerEn}</p>
                  <p className="text-xs text-slate-500">{item.answerHi}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. 100% Browser-Only Privacy Guarantee */}
      <section
        id="privacy"
        aria-labelledby="privacy-heading"
        className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row items-start gap-4"
      >
        <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="privacy-heading" className="text-sm sm:text-base font-bold text-slate-900">
            100% Browser-Only Privacy · पूर्णतः सुरक्षित व ऑफ़लाइन प्रोसेसिंग
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed max-w-3xl">
            Every resize, Name &amp; DOP text strip, signature background cleanup, and exact-KB JPEG compression runs
            directly inside your device using HTML5 Canvas. Your photos and signatures are never uploaded to any
            server. · आपके फोटो और हस्ताक्षर सीधे आपके मोबाइल या कंप्यूटर ब्राउज़र में प्रोसेस होते हैं और कभी किसी सर्वर पर नहीं भेजे जाते।
          </p>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="pb-10 pt-2 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <p>Sarkari Photo Studio · Free Client-Side Exam Photo &amp; Signature Editor</p>
        <p>Always verify latest official notification guidelines before final form submission.</p>
      </footer>
    </div>
  );
}
