/**
 * Alpha Diary → Google Drive backups.
 *
 * Install once (the app's Settings → Google Drive auto-backup shows these steps and
 * copies this script with your own key filled in):
 *   1. Open https://script.google.com and click "New project". Delete what is there and paste this.
 *   2. Click Deploy → New deployment → gear icon → Web app.
 *      Execute as: Me.  Who has access: Anyone.  Click Deploy, then Authorize access.
 *   3. Copy the "Web app" URL (ends in /exec) into the app.
 *
 * The app sends a backup whenever your data changes. Each day's backup is one file in the
 * Drive folder "Alpha Diary backups"; files older than KEEP_DAYS are moved to the bin.
 * Only someone with both the web app URL and the key below can save or read backups.
 */
const KEY = '__KEY__';
const FOLDER = 'Alpha Diary backups';
const KEEP_DAYS = 60;

function doGet(e) { return handle_((e && e.parameter) || {}, null); }

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Not JSON' }); }
  return handle_(body, body);
}

function handle_(p, body) {
  if (!p.key || p.key !== KEY) return out_({ ok: false, error: 'Wrong key' });
  const folder = folder_();
  const action = p.action || 'ping';
  if (action === 'ping') return out_({ ok: true, folder: folder.getName(), url: folder.getUrl() });
  if (action === 'list') {
    const files = [], it = folder.getFiles();
    while (it.hasNext()) {
      const f = it.next();
      if (/^(alpha-diary|trade-journal)-backup-.*\.json$/.test(f.getName()))
        files.push({ id: f.getId(), name: f.getName(), size: f.getSize(), updated: f.getLastUpdated().toISOString() });
    }
    files.sort((a, b) => (a.updated < b.updated ? 1 : -1));
    return out_({ ok: true, files: files, url: folder.getUrl() });
  }
  if (action === 'get') {
    const f = DriveApp.getFileById(String(p.id || ''));
    if (!inFolder_(f, folder)) return out_({ ok: false, error: 'Not one of your backups' });
    return out_({ ok: true, name: f.getName(), data: JSON.parse(f.getBlob().getDataAsString()) });
  }
  if (action === 'save') {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(p.day || '') ? p.day : Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
    const name = 'alpha-diary-backup-' + day + '.json', text = JSON.stringify(body.data);
    const it = folder.getFilesByName(name);
    if (it.hasNext()) it.next().setContent(text); else folder.createFile(name, text, 'application/json');
    prune_(folder);
    return out_({ ok: true, name: name, saved: new Date().toISOString(), url: folder.getUrl() });
  }
  return out_({ ok: false, error: 'Unknown action' });
}

function folder_() {
  const it = DriveApp.getFoldersByName(FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
}

function inFolder_(file, folder) {
  const it = file.getParents();
  while (it.hasNext()) if (it.next().getId() === folder.getId()) return true;
  return false;
}

function prune_(folder) {
  const cutoff = new Date(Date.now() - KEEP_DAYS * 864e5), it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next(), m = f.getName().match(/^(?:alpha-diary|trade-journal)-backup-(\d{4}-\d{2}-\d{2})\.json$/);
    if (m && new Date(m[1]) < cutoff) f.setTrashed(true);
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
