import { motion } from 'framer-motion';
import { Download, ShieldCheck, Eye, EyeOff, Lock, Shuffle } from 'lucide-react';
import type { AnonymizationResult } from '@/lib/ai-engine';
import { dataToCSV } from '@/lib/ai-engine';
import { Button } from '@/components/ui/button';

interface ResultsViewProps {
  result: AnonymizationResult;
  onReset: () => void;
}

const ACTION_LABELS: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  suppress: { label: 'Suppressed', icon: <EyeOff className="h-3.5 w-3.5" />, color: 'text-destructive' },
  mask: { label: 'Masked', icon: <Eye className="h-3.5 w-3.5" />, color: 'text-warning' },
  tokenize: { label: 'Tokenized', icon: <Shuffle className="h-3.5 w-3.5" />, color: 'text-primary' },
  generalize: { label: 'Generalized', icon: <Lock className="h-3.5 w-3.5" />, color: 'text-accent-foreground' },
  keep: { label: 'Kept', icon: <ShieldCheck className="h-3.5 w-3.5" />, color: 'text-success' },
};

export function ResultsView({ result, onReset }: ResultsViewProps) {
  const { summary, anonymizedData } = result;

  const handleDownload = () => {
    const csv = dataToCSV(anonymizedData);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anonymized_dataset.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewData = anonymizedData.slice(0, 5);
  const previewHeaders = previewData.length > 0 ? Object.keys(previewData[0]) : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto space-y-8"
    >
      {/* Summary Header */}
      <div className="text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
          className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-success/10 mb-4"
        >
          <ShieldCheck className="h-8 w-8 text-success" />
        </motion.div>
        <h2 className="text-2xl font-bold text-foreground">Anonymization Complete</h2>
        <p className="text-muted-foreground mt-1">
          {summary.totalRecords} records processed · {summary.columnsDetected} sensitive fields detected
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Suppressed', value: summary.columnsSuppressed, color: 'bg-destructive/10 text-destructive' },
          { label: 'Masked', value: summary.columnsMasked, color: 'bg-warning/10 text-warning' },
          { label: 'Tokenized', value: summary.columnsTokenized, color: 'bg-primary/10 text-primary' },
          { label: 'Generalized', value: summary.columnsGeneralized, color: 'bg-accent text-accent-foreground' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * i }}
            className={`rounded-lg p-4 text-center ${stat.color}`}
          >
            <div className="text-2xl font-bold font-mono">{stat.value}</div>
            <div className="text-xs mt-1 opacity-80">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Detected Columns Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Detected Sensitive Fields</h3>
        </div>
        <div className="divide-y divide-border">
          {summary.detectedColumns.map((col, i) => {
            const actionInfo = ACTION_LABELS[col.action];
            return (
              <motion.div
                key={col.columnName}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                className="flex items-center justify-between px-5 py-3"
              >
                <div className="flex items-center gap-3">
                  <code className="text-sm font-mono text-foreground bg-muted px-2 py-0.5 rounded">
                    {col.columnName}
                  </code>
                  <span className="text-xs text-muted-foreground capitalize">
                    {col.detectionType.replace('_', ' ')}
                  </span>
                </div>
                <div className={`flex items-center gap-1.5 text-xs font-medium ${actionInfo.color}`}>
                  {actionInfo.icon}
                  {actionInfo.label}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Preview Table */}
      {previewHeaders.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">Preview (first 5 rows)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {previewHeaders.map(h => (
                    <th key={h} className="px-4 py-2 text-left font-mono text-xs text-muted-foreground">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewData.map((row, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    {previewHeaders.map(h => (
                      <td key={h} className="px-4 py-2 font-mono text-xs text-foreground">
                        {String(row[h] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-center gap-4">
        <Button onClick={handleDownload} size="lg" className="gap-2 glow-primary">
          <Download className="h-4 w-4" />
          Download Anonymized CSV
        </Button>
        <Button onClick={onReset} variant="outline" size="lg">
          Process Another File
        </Button>
      </div>
    </motion.div>
  );
}
