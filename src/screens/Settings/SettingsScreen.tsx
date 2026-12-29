import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import { exportBackup, importBackup, serializeBackup } from '../../db/backup';
import { MAX_BACKUP_BYTES, parseBackup, type Backup } from '../../db/backupValidation';
import { saveUnit } from '../../db/preferences';
import { localDate } from '../../logic/dates';
import { canShareBackup, deliverBackup, readBackupFile } from '../../components/backupFiles';
import { Dialog } from '../../components/Dialog';
import { ActionError, Message, PageHeader } from '../../components/PageHeader';
import { useAction } from '../../components/useAction';

export default function SettingsScreen() {
  const settings = useLiveQuery(() => db.settings.get('preferences'));
  const [prepared, setPrepared] = useState<{ file: File; exportedAt: number } | null>(null);
  const [pendingImport, setPendingImport] = useState<Backup | null>(null);
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const action = useAction();
  async function saveFile(preferShare = true) {
    if (!prepared) return;
    if (await deliverBackup(prepared.file, preferShare)) {
      await db.settings.update('preferences', { lastExportAt: Date.now() });
      setNotice('Backup handed to the share sheet or download. Keep a copy in a safe place.');
      setPrepared(null);
    }
  }
  return <main className="app-shell">
    <PageHeader title="Settings & backup" backTo="/" />
    {!settings ? <Message>Loading settings…</Message> : <>
      <section className="panel"><h2 className="section-title">Weight unit</h2>
        <div className="segmented-control" aria-label="Weight unit">{(['kg', 'lb'] as const).map((unit) => <button type="button" key={unit} aria-pressed={settings.unit === unit} disabled={action.busy}
          onClick={() => { void action.run(() => saveUnit(unit)); }}>{unit}</button>)}</div>
        <p className="muted small">Applies to weight entry and display for workouts and body weight.</p>
      </section>
      <section className="panel"><h2 className="section-title">Your backup</h2>
        <p className="small">All exercises, workouts, body weight and settings are included. Save the JSON file somewhere you can recover it.</p>
        <p className="small" data-testid="last-export">Last export: {settings.lastExportAt === undefined ? 'Never' : new Date(settings.lastExportAt).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
        <button type="button" className="primary full-width" disabled={action.busy} onClick={() => { void action.run(async () => {
          const backup = await exportBackup();
          const file = new File([serializeBackup(backup)], `gym-tracker-${localDate()}-${backup.exportedAt}.json`, { type: 'application/json' });
          setPrepared({ file, exportedAt: backup.exportedAt }); setNotice('');
        }); }}>Export all data</button>
        <button type="button" className="secondary full-width import-button" disabled={action.busy} onClick={() => input.current?.click()}>Import backup</button>
        <input className="sr-only" ref={input} type="file" accept=".json,application/json" aria-label="Choose backup file" disabled={action.busy} onChange={(e) => {
          const file = e.currentTarget.files?.[0]; e.currentTarget.value = '';
          if (file) void action.run(async () => {
            setNotice('');
            if (file.size > MAX_BACKUP_BYTES) throw new Error('Choose a backup smaller than 50 MB.');
            setPendingImport(parseBackup(await readBackupFile(file)));
          });
        }} />
      </section>
      <p className="muted small">This notebook stays on this device. There is no account, server or sync. Clearing website data can remove your logs.</p>
    </>}
    {!prepared && !pendingImport && <ActionError error={action.error} />}
    {notice && <Message>{notice}</Message>}
    {prepared && <Dialog title="Save backup" onClose={() => { if (!action.busy) setPrepared(null); }}>
      <p className="small">Snapshot prepared {new Date(prepared.exportedAt).toLocaleString()}. Save this file in Files or another safe location.</p>
      <ActionError error={action.error} />
      <button type="button" className="primary full-width" disabled={action.busy} onClick={() => { void action.run(() => saveFile()); }}>{canShareBackup(prepared.file) ? 'Share backup' : 'Download backup'}</button>
      {canShareBackup(prepared.file) && <button type="button" className="text-button full-width" disabled={action.busy} onClick={() => { void action.run(() => saveFile(false)); }}>Download instead</button>}
    </Dialog>}
    {pendingImport && <Dialog title="Replace all data?" onClose={() => { if (!action.busy) setPendingImport(null); }}>
      <p>The file is valid. Importing will replace every current exercise, workout, body weight entry and setting. This cannot be undone.</p>
      <p className="small">Backup from {new Date(pendingImport.exportedAt).toLocaleString()}: {pendingImport.data.exercises.length} exercises, {pendingImport.data.dayExercises.length} workout exercise entries, {pendingImport.data.sets.length} sets and {pendingImport.data.bodyWeights.length} body weight entries.</p>
      <ActionError error={action.error} />
      <div className="button-row"><button type="button" className="secondary" disabled={action.busy} onClick={() => setPendingImport(null)}>Cancel</button>
        <button type="button" className="danger" disabled={action.busy} onClick={() => { void action.run(async () => {
          await importBackup(pendingImport); setPendingImport(null); setNotice('Backup imported. Your notebook has been replaced.');
        }); }}>{action.busy ? 'Importing…' : 'Replace data'}</button></div>
    </Dialog>}
  </main>;
}
