
import React, { useState, useCallback, useRef } from 'react';
import { AspectRatio, InfographicState, InfographicPrompt } from './types';
import { generateInfographic, splitStudyMaterial } from './services/geminiService';
import { Button } from './components/Button';
import { AspectSelector } from './components/AspectSelector';

declare const pdfjsLib: any;

const App: React.FC = () => {
  const [state, setState] = useState<InfographicState>({
    images: [],
    activeIndex: 0,
    history: [],
    aspectRatio: '3:4',
    isGenerating: false,
    isAnalyzing: false,
    studyPrompts: [],
    error: null,
  });
  const [currentPromptOverride, setCurrentPromptOverride] = useState('');
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const extractTextFromPdf = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";
    const numPages = Math.min(pdf.numPages, 15);
    for (let i = 1; i <= numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map((item: any) => item.str);
      fullText += strings.join(" ") + "\n";
    }
    return fullText;
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setState(prev => ({ ...prev, isAnalyzing: true, error: null, images: [], studyPrompts: [] }));
    
    try {
      const text = await extractTextFromPdf(file);
      if (!text.trim()) throw new Error("Could not extract text from PDF.");
      
      const prompts = await splitStudyMaterial(text);
      setState(prev => ({ 
        ...prev, 
        studyPrompts: prompts, 
        isAnalyzing: false 
      }));
    } catch (err: any) {
      setState(prev => ({ ...prev, isAnalyzing: false, error: err.message }));
    }
  };

  const handleGenerateAll = async () => {
    if (state.studyPrompts.length === 0) return;

    setState(prev => ({ ...prev, isGenerating: true, error: null, images: [] }));
    
    const generatedImages: string[] = [];
    try {
      for (let i = 0; i < state.studyPrompts.length; i++) {
        const url = await generateInfographic(state.studyPrompts[i].prompt, state.aspectRatio);
        generatedImages.push(url);
        // Progressive update
        setState(prev => ({ ...prev, images: [...generatedImages] }));
      }
      setState(prev => ({ ...prev, isGenerating: false }));
    } catch (err: any) {
      setState(prev => ({ ...prev, isGenerating: false, error: "One or more images failed to generate: " + err.message }));
    }
  };

  const handleEditActive = async () => {
    if (!currentPromptOverride || state.images.length === 0) return;

    setState(prev => ({ ...prev, isGenerating: true, error: null }));
    try {
      const updatedUrl = await generateInfographic(
        currentPromptOverride,
        state.aspectRatio,
        state.images[state.activeIndex]
      );
      const newImages = [...state.images];
      newImages[state.activeIndex] = updatedUrl;
      setState(prev => ({ ...prev, images: newImages, isGenerating: false }));
      setCurrentPromptOverride('');
    } catch (err: any) {
      setState(prev => ({ ...prev, isGenerating: false, error: err.message }));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-12 min-h-screen flex flex-col">
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6 border-b border-slate-800 pb-8">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
            StudyFix Pro
          </h1>
          <p className="text-slate-400 mt-1 flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
            Multi-Topic Visual Study Engine
          </p>
        </div>
        
        <div className="flex gap-4">
          <input type="file" ref={pdfInputRef} onChange={handlePdfUpload} className="hidden" accept="application/pdf" />
          <Button variant="primary" onClick={() => pdfInputRef.current?.click()} isLoading={state.isAnalyzing}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Upload Material
          </Button>
          <Button variant="ghost" onClick={() => {
            setState(prev => ({ ...prev, images: [], studyPrompts: [], error: null, activeIndex: 0 }));
            setCurrentPromptOverride('');
          }}>
            Reset
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-grow">
        {/* Main Display Area */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="relative flex-grow min-h-[550px] bg-slate-900/50 rounded-3xl border border-slate-800 overflow-hidden shadow-2xl flex items-center justify-center group">
            {state.isGenerating && (
              <div className="absolute inset-0 z-30 glass flex flex-col items-center justify-center gap-6 text-center p-8">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-cyan-400 font-bold text-sm">
                      {state.images.length}/{state.studyPrompts.length}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-2xl font-bold text-white">Visualizing Sub-topics...</p>
                  <p className="text-slate-400 text-sm max-w-xs mx-auto italic">
                    Gemini is illustrating segment {state.images.length + 1} of {state.studyPrompts.length}.
                  </p>
                </div>
              </div>
            )}

            {state.images.length > 0 ? (
              <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
                <img 
                  src={state.images[state.activeIndex]} 
                  alt={`Topic ${state.activeIndex + 1}`} 
                  className="max-w-full max-h-full object-contain p-6"
                />
                
                {state.images.length > 1 && (
                  <>
                    <button 
                      onClick={() => setState(s => ({ ...s, activeIndex: Math.max(0, s.activeIndex - 1) }))}
                      className="absolute left-4 p-3 rounded-full bg-slate-800/80 text-white hover:bg-slate-700 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </button>
                    <button 
                      onClick={() => setState(s => ({ ...s, activeIndex: Math.min(s.images.length - 1, s.activeIndex + 1) }))}
                      className="absolute right-4 p-3 rounded-full bg-slate-800/80 text-white hover:bg-slate-700 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </button>
                    <div className="absolute bottom-6 flex gap-2">
                      {state.images.map((_, i) => (
                        <div key={i} className={`h-1.5 w-6 rounded-full transition-all ${i === state.activeIndex ? 'bg-cyan-500 w-10' : 'bg-slate-700'}`} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="text-center p-12 space-y-6">
                <div className="w-24 h-24 bg-indigo-500/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-indigo-500/10">
                  <svg className="w-12 h-12 text-indigo-400 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-2xl font-semibold text-slate-200">
                  {state.studyPrompts.length > 0 ? "Ready to Visualise" : "Upload your Coursework"}
                </h3>
                <p className="text-slate-500 max-w-sm mx-auto">
                  {state.studyPrompts.length > 0 
                    ? `Gemini found ${state.studyPrompts.length} topics in your material. Press 'Generate Gallery' to create all visuals.`
                    : "Upload a PDF. We'll automatically split complex material into logical visual chapters for easier studying."}
                </p>
                {state.studyPrompts.length > 0 && !state.isGenerating && (
                  <Button onClick={handleGenerateAll} className="px-10">Generate {state.studyPrompts.length} Visuals</Button>
                )}
              </div>
            )}
          </div>

          {/* Thumbnail Bar */}
          {state.images.length > 0 && (
            <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
              {state.images.map((img, i) => (
                <button 
                  key={i}
                  onClick={() => setState(s => ({ ...s, activeIndex: i }))}
                  className={`flex-shrink-0 w-24 aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all ${state.activeIndex === i ? 'border-cyan-500 scale-105 shadow-lg shadow-cyan-500/20' : 'border-slate-800 opacity-60 hover:opacity-100'}`}
                >
                  <img src={img} className="w-full h-full object-cover" alt={`Thumb ${i}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Controls Sidebar */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-5">
            <h3 className="font-bold text-lg text-slate-200 flex items-center gap-2">
              <svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 20 20"><path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z"/></svg>
              Topic Structure
            </h3>

            <div className="space-y-2 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
              {state.studyPrompts.length > 0 ? (
                state.studyPrompts.map((p, i) => (
                  <div key={i} className={`p-4 rounded-2xl border transition-all ${state.activeIndex === i ? 'bg-indigo-500/10 border-indigo-500/50' : 'bg-slate-950/50 border-slate-800'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-bold text-slate-500 uppercase">Part {i+1}</span>
                      {state.images[i] && (
                        <span className="bg-green-500/20 text-green-400 text-[10px] px-2 py-0.5 rounded-full uppercase font-bold">Ready</span>
                      )}
                    </div>
                    <h4 className="font-semibold text-slate-200 text-sm mb-1">{p.title}</h4>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{p.prompt}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-600 italic text-sm border-2 border-dashed border-slate-800 rounded-2xl">
                  Analyze a PDF to see topics
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-4">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Global Aspect Ratio</label>
              <AspectSelector 
                current={state.aspectRatio} 
                onChange={(ratio) => setState(prev => ({ ...prev, aspectRatio: ratio }))} 
              />
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
             <h4 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                Refine Current Visual
             </h4>
             <textarea 
                value={currentPromptOverride}
                onChange={(e) => setCurrentPromptOverride(e.target.value)}
                placeholder="E.g. 'Use darker colors' or 'Focus more on the second point'..."
                className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl px-4 py-3 focus:ring-2 focus:ring-blue-500/50 outline-none text-slate-300 text-xs h-24 resize-none"
             />
             <Button 
                variant="secondary" 
                onClick={handleEditActive} 
                disabled={!state.images[state.activeIndex] || !currentPromptOverride}
                isLoading={state.isGenerating}
                className="w-full py-2 text-sm"
             >
                Update Slide {state.activeIndex + 1}
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
