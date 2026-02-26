import { useState, useCallback } from 'react';
import Papa from 'papaparse';
import { motion } from 'framer-motion';
import { Shield, Lock, Database } from 'lucide-react';
import { FileUpload } from '@/components/FileUpload';
import { ProcessingView } from '@/components/ProcessingView';
import { ResultsView } from '@/components/ResultsView';
import { detectSensitiveColumns, anonymizeDataset, type AnonymizationResult } from '@/lib/ai-engine';

type AppState = 'upload' | 'processing' | 'results';

const Index = () => {
  const [state, setState] = useState<AppState>('upload');
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<AnonymizationResult | null>(null);

  const processFile = useCallback((file: File) => {
    setState('processing');
    setStep(0);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parsed) => {
        const data = parsed.data as Record<string, unknown>[];

        // Simulate stepped processing for UX
        const delays = [400, 800, 1400, 2000, 2400];
        delays.forEach((d, i) => setTimeout(() => setStep(i + 1), d));

        setTimeout(() => {
          const detected = detectSensitiveColumns(data);
          const anonymized = anonymizeDataset(data, detected);
          setResult(anonymized);
          setState('results');
        }, 2800);
      },
      error: () => {
        setState('upload');
      },
    });
  }, []);

  const handleReset = () => {
    setState('upload');
    setResult(null);
    setStep(0);
  };

  return (
    <div className="min-h-screen bg-background bg-grid relative">
      {/* Gradient overlay */}
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-background via-transparent to-background" />

      <div className="relative z-10">
        {/* Header */}
        <header className="border-b border-border bg-card/50 backdrop-blur-md">
          <div className="container mx-auto flex items-center justify-between py-4 px-6">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-primary/10 glow-primary">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground tracking-tight">
                  Healthcare Anonymizer
                </h1>
                <p className="text-xs text-muted-foreground">AI-Powered Data Privacy</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Lock className="h-3 w-3" /> Client-side only
              </span>
              <span className="flex items-center gap-1.5">
                <Database className="h-3 w-3" /> No data leaves your browser
              </span>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-6 py-16">
          {state === 'upload' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-8"
            >
              <div className="text-center max-w-xl mx-auto">
                <h2 className="text-3xl font-bold text-gradient mb-3">
                  Protect Patient Privacy
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  Upload a healthcare CSV dataset. Our AI automatically detects sensitive
                  information and applies suppression, masking, tokenization, generalization
                  and K-anonymity — entirely in your browser.
                </p>
              </div>

              <FileUpload onFileSelect={processFile} isProcessing={false} />

              {/* Feature cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mt-12">
                {[
                  {
                    title: 'Smart Detection',
                    desc: 'NLP-based entity recognition for names, phones, emails, locations, and IDs',
                  },
                  {
                    title: 'Multi-Technique',
                    desc: 'Suppression, masking, tokenization, generalization & K-anonymity clustering',
                  },
                  {
                    title: '100% Private',
                    desc: 'All processing happens locally in your browser. No data is ever uploaded',
                  },
                ].map((card, i) => (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.1 }}
                    className="rounded-xl border border-border bg-card/50 p-5 card-glow"
                  >
                    <h3 className="text-sm font-semibold text-foreground mb-1">{card.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{card.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {state === 'processing' && <ProcessingView step={step} />}

          {state === 'results' && result && (
            <ResultsView result={result} onReset={handleReset} />
          )}
        </main>
      </div>
    </div>
  );
};

export default Index;
