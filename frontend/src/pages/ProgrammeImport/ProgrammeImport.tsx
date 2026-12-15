import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  usePreviewProgrammeImportMutation,
  useImportProgrammeMutation,
  type ProgrammeImportPreview,
  type ProgrammeImportResult,
} from '@indy-kitty/shared';
import { Button } from '../../components/WorkoutBuilder/Button';
import { TextField } from '../../components/WorkoutBuilder/fields/TextField';
import { PageHeader, Card, uiStyles as ui } from '../../components/ui';
import { UploadDropzone } from '../../components/coaching/import/UploadDropzone';
import { ImportPreview } from '../../components/coaching/import/ImportPreview';
import styles from '../../components/coaching/import/Import.module.css';

const errorMessage = (err: unknown, fallback: string) =>
  (err as { data?: { error?: string } })?.data?.error ?? fallback;

const formFor = (file: File, name?: string) => {
  const form = new FormData();
  form.append('file', file);
  if (name) form.append('name', name);
  return form;
};

export const ProgrammeImport = () => {
  const [previewImport, previewState] = usePreviewProgrammeImportMutation();
  const [runImport, importState] = useImportProgrammeMutation();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ProgrammeImportPreview | null>(null);
  const [name, setName] = useState('');
  const [result, setResult] = useState<ProgrammeImportResult | null>(null);
  const [error, setError] = useState('');

  const handleFile = async (picked: File) => {
    setFile(picked);
    setPreview(null);
    setResult(null);
    setError('');
    try {
      const data = await previewImport(formFor(picked)).unwrap();
      setPreview(data);
      setName(data.name);
    } catch (err) {
      setError(errorMessage(err, 'Could not read that spreadsheet.'));
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setError('');
    try {
      setResult(await runImport(formFor(file, name.trim())).unwrap());
    } catch (err) {
      setError(errorMessage(err, 'Import failed.'));
    }
  };

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Coaching"
        title="Import a programme"
        subtitle="Upload your coaching spreadsheet. Each DAY sheet becomes a session; new exercises are added to your bank."
      />

      {result ? (
        <Card title="Imported">
          <p>
            <strong>{result.name}</strong> — {result.sessions} sessions, {result.exercises} exercises.
          </p>
          {result.createdExercises.length > 0 && (
            <p className={ui.muted}>
              Added {result.createdExercises.length} new exercises to your bank: {result.createdExercises.join(', ')}
            </p>
          )}
          <div className={styles.confirmBar}>
            <Link className={ui.linkButton} to={`/programmes/${result.list._id}`}>
              Open in builder
            </Link>
            <button type="button" className={ui.linkButton} onClick={() => setResult(null)}>
              Import another
            </button>
          </div>
        </Card>
      ) : (
        <>
          <UploadDropzone onFile={handleFile} disabled={previewState.isLoading || importState.isLoading} />
          {previewState.isLoading && <p className={ui.muted}>Reading {file?.name}…</p>}
          {error && <p className={ui.error}>{error}</p>}
          {preview && (
            <>
              <div className={styles.confirmBar}>
                <TextField label="Programme name" value={name} onChange={setName} />
                <Button disabled={!name.trim() || importState.isLoading} onClick={handleImport}>
                  {importState.isLoading ? 'Importing…' : `Import ${preview.preview.sessions.length} sessions`}
                </Button>
              </div>
              <ImportPreview preview={preview.preview} />
            </>
          )}
        </>
      )}
    </div>
  );
};
