import { SECTION_LABEL, type ProgrammeImportPreview } from '@indy-kitty/shared';
import { Card, uiStyles as ui } from '../../ui';
import styles from './Import.module.css';

const SECTION_ORDER = ['warmup', 'main', 'cooldown'] as const;

export const ImportPreview = ({ preview }: { preview: ProgrammeImportPreview['preview'] }) => (
  <div className={styles.previewGrid}>
    {preview.skippedSheets.length > 0 && (
      <p className={ui.muted}>Not imported (no programme found): {preview.skippedSheets.join(', ')}</p>
    )}
    {preview.sessions.map((session) => (
      <Card key={session.sheetName} title={`${session.title} · ${session.exercises.length} exercises`}>
        {SECTION_ORDER.map((type) => {
          const rows = session.exercises.filter((e) => e.section === type);
          if (!rows.length) return null;
          return (
            <table key={type} className={styles.table}>
              <caption>{SECTION_LABEL[type]}</caption>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Exercise</th>
                  <th scope="col">Sets × reps</th>
                  <th scope="col">Tempo</th>
                  <th scope="col">Rest</th>
                  <th scope="col">RPE</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={`${e.exerciseId}-${e.name}`}>
                    <td>{e.exerciseId}</td>
                    <td>
                      {e.videoUrl ? (
                        <a href={e.videoUrl} target="_blank" rel="noreferrer">
                          {e.name}
                        </a>
                      ) : (
                        e.name
                      )}
                      {e.notes.length > 0 && <div className={ui.muted}>{e.notes.join(' · ')}</div>}
                    </td>
                    <td>
                      {e.sets} × {e.reps}
                    </td>
                    <td>{e.tempo ?? '—'}</td>
                    <td>{e.restSeconds !== null ? `${e.restSeconds}s` : '—'}</td>
                    <td>{e.rpe ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })}
      </Card>
    ))}
  </div>
);
