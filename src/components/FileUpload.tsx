import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, X } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  isProcessing: boolean;
}

export function FileUpload({ onFileSelect, isProcessing }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const clearFile = () => setSelectedFile(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-2xl mx-auto"
    >
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`
          relative rounded-xl border-2 border-dashed p-12 text-center transition-all duration-300 cursor-pointer
          ${dragOver ? 'border-primary bg-accent/30 glow-primary' : 'border-border hover:border-primary/50 hover:bg-muted/30'}
          ${isProcessing ? 'pointer-events-none opacity-60' : ''}
        `}
        onClick={() => !selectedFile && document.getElementById('csv-input')?.click()}
      >
        {/* Scan line animation on drag */}
        {dragOver && (
          <div className="absolute inset-0 overflow-hidden rounded-xl">
            <div className="absolute inset-x-0 h-px bg-primary/60 animate-scan-line" />
          </div>
        )}

        <input
          id="csv-input"
          type="file"
          accept=".csv"
          onChange={handleFileInput}
          className="hidden"
        />

        {selectedFile ? (
          <div className="flex items-center justify-center gap-4">
            <FileText className="h-10 w-10 text-primary" />
            <div className="text-left">
              <p className="font-medium text-foreground">{selectedFile.name}</p>
              <p className="text-sm text-muted-foreground">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
            {!isProcessing && (
              <button
                onClick={(e) => { e.stopPropagation(); clearFile(); }}
                className="ml-4 p-1.5 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            <Upload className="h-12 w-12 mx-auto mb-4 text-primary/60" />
            <p className="text-lg font-medium text-foreground mb-1">
              Drop your CSV file here
            </p>
            <p className="text-sm text-muted-foreground">
              or click to browse · CSV files only
            </p>
          </>
        )}
      </div>
    </motion.div>
  );
}
