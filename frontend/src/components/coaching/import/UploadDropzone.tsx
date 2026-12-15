import { useRef, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import styles from './Import.module.css';

interface UploadDropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

export const UploadDropzone = ({ onFile, disabled }: UploadDropzoneProps) => {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      className={`${styles.dropzone} ${over ? styles.dropzoneOver : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) pick(e.dataTransfer.files);
      }}
    >
      <FileSpreadsheet size={32} aria-hidden />
      <p>Drop a coaching spreadsheet (.xlsx) here</p>
      <button type="button" className={styles.browse} disabled={disabled} onClick={() => input.current?.click()}>
        Choose file
      </button>
      <input
        ref={input}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        hidden
        onChange={(e) => pick(e.target.files)}
      />
    </div>
  );
};
