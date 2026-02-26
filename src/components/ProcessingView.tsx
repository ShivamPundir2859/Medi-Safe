import { motion } from 'framer-motion';
import { Shield, Loader2 } from 'lucide-react';

const STEPS = [
  'Parsing CSV data...',
  'Scanning for sensitive fields...',
  'Detecting PII patterns...',
  'Applying anonymization...',
  'Generating report...',
];

interface ProcessingViewProps {
  step: number;
}

export function ProcessingView({ step }: ProcessingViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-md mx-auto text-center py-12"
    >
      <div className="relative inline-flex mb-8">
        <Shield className="h-16 w-16 text-primary animate-pulse-glow" />
        <Loader2 className="absolute -right-2 -bottom-2 h-6 w-6 text-primary animate-spin" />
      </div>

      <h2 className="text-xl font-semibold text-foreground mb-6">
        Processing Dataset
      </h2>

      <div className="space-y-3">
        {STEPS.map((label, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: i <= step ? 1 : 0.3, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center gap-3 text-sm"
          >
            <div
              className={`h-2 w-2 rounded-full transition-colors ${
                i < step ? 'bg-success' : i === step ? 'bg-primary animate-pulse-glow' : 'bg-muted'
              }`}
            />
            <span className={i <= step ? 'text-foreground' : 'text-muted-foreground'}>
              {label}
            </span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
