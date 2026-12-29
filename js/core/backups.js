import { $ } from './dom.js';
import { parseBackup } from './storage.js';

export function initializeBackups(records) {
  /* EXPORT BACKUP */

  $('export').onclick = () => {
    const a = document.createElement('a');

    a.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify(records.read())],
        { type: 'application/json' }
      )
    );

    a.download = 'maple-protein-backup.json';
    a.click();

    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /* RESTORE BACKUP */

  $('import').onchange = async () => {
    const input = $('import');
    const file = input.files[0];

    if (!file) return;

    const before = records.read();
    let candidate;

    try {
      candidate = parseBackup(await file.text());
    } catch {
      alert(
        'Cannot read or validate this backup. ' +
        'Nothing was restored.'
      );
      return;
    } finally {
      input.value = '';
    }

    if (before !== records.read()) {
      alert(
        'Records changed while reading the backup. ' +
        'Please try again.'
      );
      return;
    }

    if (!confirm('Replace current records with backup?')) {
      return;
    }

    records.restore(candidate);
  };
}
