import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { CanvasError } from '@github/copilot-sdk/extension';

const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor']);
const MAX_FILES = 500;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function validateRoot(root) {
  if (!root || typeof root !== 'string') return null;
  if (!path.isAbsolute(root)) return null;
  return path.resolve(root);
}

async function readJsonAtomicTarget(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(raw);
    if (data.format !== 'ralph-project-artifacts' || data.version !== 1 || !Array.isArray(data.references)) {
      throw new Error('Unrecognized artifact data format.');
    }
    const validReferences = data.references.every((reference) =>
      reference &&
      typeof reference.id === 'string' &&
      typeof reference.title === 'string' &&
      typeof reference.value === 'string' &&
      (reference.kind === 'file' || (reference.kind === 'url' && /^https?:\/\//i.test(reference.value)))
    );
    if (!validReferences) {
      throw new Error('Artifact reference data is invalid.');
    }
    return data;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { format: 'ralph-project-artifacts', version: 1, references: [] };
    }
    throw new CanvasError('corrupt-state', `Could not read artifact state: ${error.message}`);
  }
}

async function writeJsonAtomic(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = path.join(path.dirname(filePath), `.artifacts-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`);
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), { encoding: 'utf8', flag: 'wx' });
  try {
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, { force: true });
    throw error;
  }
}

async function scanFiles(root) {
  const found = [];
  async function walk(directory) {
    if (found.length >= MAX_FILES) return;
    let entries;
    try {
      entries = await fs.readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= MAX_FILES) break;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await walk(path.join(directory, entry.name));
      } else if (entry.isFile()) {
        const absolute = path.join(directory, entry.name);
        found.push(path.relative(root, absolute).replaceAll(path.sep, '/'));
      }
    }
  }
  await walk(root);
  return found.sort((a, b) => a.localeCompare(b));
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

export async function createCanvasServer({ instanceId, workspaceRoot }) {
  let root = validateRoot(workspaceRoot);
  if (!root) {
    try {
      root = await fs.realpath(process.cwd());
    } catch {
      throw new CanvasError('invalid-workspace', 'A valid workspaceRoot is required to open this canvas.');
    }
  }

  let statePath = path.join(root, '.github', 'ralph-artifact-viewer.json');
  let data = await readJsonAtomicTarget(statePath);

  async function state() {
    data = await readJsonAtomicTarget(statePath);
    return {
      workspaceRoot: root,
      files: await scanFiles(root),
      references: data.references,
    };
  }

  async function setWorkspace(nextRoot) {
    const resolved = validateRoot(nextRoot);
    if (!resolved) throw new CanvasError('invalid-input', 'workspaceRoot must be an absolute path.');
    root = resolved;
    statePath = path.join(root, '.github', 'ralph-artifact-viewer.json');
    data = await readJsonAtomicTarget(statePath);
  }

  async function refresh() {
    return state();
  }

  async function addReference(input) {
    if (!input || typeof input !== 'object') {
      throw new CanvasError('invalid-input', 'Reference input must be an object.');
    }
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const value = typeof input.value === 'string' ? input.value.trim() : '';
    if (!title || title.length > 120 || !value || value.length > 2048) {
      throw new CanvasError('invalid-input', 'Provide a valid title and value.');
    }
    const kind = input.kind === 'url' || /^https?:\/\//i.test(value) ? 'url' : 'file';
    if (kind === 'url' && !/^https?:\/\//i.test(value)) {
      throw new CanvasError('invalid-input', 'URL references must start with http:// or https://.');
    }

    data = await readJsonAtomicTarget(statePath);
    const reference = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      value,
      kind,
    };
    data.references.push(reference);
    await writeJsonAtomic(statePath, data).catch((error) => {
      throw new CanvasError('storage-error', `Could not save artifact state: ${error.message}`);
    });
    return state();
  }

  async function removeReference(id) {
    if (typeof id !== 'string' || !id) {
      throw new CanvasError('invalid-input', 'A reference id is required.');
    }
    data = await readJsonAtomicTarget(statePath);
    const before = data.references.length;
    data.references = data.references.filter((reference) => reference.id !== id);
    if (data.references.length === before) {
      throw new CanvasError('not-found', 'Reference not found.');
    }
    await writeJsonAtomic(statePath, data).catch((error) => {
      throw new CanvasError('storage-error', `Could not save artifact state: ${error.message}`);
    });
    return state();
  }

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Project Artifacts</title>
  <style>
    :root { color-scheme: dark; --bg:#0b1020; --panel:#11182a; --line:#26324d; --text:#edf3ff; --muted:#9aabc7; --accent:#77a7ff; }
    * { box-sizing:border-box; }
    body { margin:0; font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif; background:var(--bg); color:var(--text); }
    main { max-width:1100px; margin:auto; padding:24px; }
    header { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-bottom:18px; }
    h1 { margin:0; font-size:22px; } h2 { margin:0 0 10px; font-size:15px; }
    .mono { color:var(--muted); font-family:ui-monospace,SFMono-Regular,Consolas,monospace; overflow-wrap:anywhere; }
    .grid { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(280px,.65fr); gap:16px; }
    section, form { border:1px solid var(--line); border-radius:12px; background:var(--panel); padding:16px; }
    .files { max-height:calc(100vh - 220px); overflow:auto; }
    ul { list-style:none; margin:0; padding:0; } li { border-top:1px solid var(--line); padding:8px 4px; }
    li:first-child { border-top:0; }
    .row { display:flex; justify-content:space-between; align-items:center; gap:8px; }
    label { display:block; margin:10px 0 6px; color:var(--muted); }
    input, select, button { font:inherit; }
    input, select { width:100%; border:1px solid var(--line); border-radius:8px; background:#0b1020; color:var(--text); padding:9px 10px; }
    button { border:1px solid var(--line); border-radius:8px; background:#1a2540; color:var(--text); padding:8px 10px; cursor:pointer; }
    button:hover { border-color:var(--accent); } button:focus-visible,input:focus-visible,select:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
    .remove { color:#ffb4b4; } .count { color:var(--muted); }
    #status { min-height:20px; color:var(--muted); } a { color:var(--accent); }
    @media (max-width:760px) { .grid { grid-template-columns:1fr; } .files { max-height:none; } }
  </style>
</head>
<body>
<main>
  <header><div><h1>Project Artifacts</h1><div class="mono" id="root"></div></div><button id="refresh" type="button">Refresh</button></header>
  <p id="status" role="status" aria-live="polite"></p>
  <div class="grid">
    <section><div class="row"><h2>Workspace files</h2><span class="count" id="fileCount"></span></div><div class="files"><ul id="files"></ul></div></section>
    <section>
      <h2>References</h2>
      <ul id="references"></ul>
      <form id="referenceForm">
        <label for="title">Title</label><input id="title" name="title" required maxlength="120">
        <label for="kind">Kind</label><select id="kind" name="kind"><option value="file">File</option><option value="url">URL</option></select>
        <label for="value">File path or URL</label><input id="value" name="value" required maxlength="2048">
        <div style="margin-top:12px"><button type="submit">Add reference</button></div>
      </form>
    </section>
  </div>
</main>
<script>
  const status = document.querySelector('#status');
  function setStatus(message) { status.textContent = message; }
  function escapeHtml(value) {
    return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#039;");
  }
  async function api(url, options) {
    const response = await fetch(url, options);
    const body = await response.json().catch(() => ({ error: 'Request failed.' }));
    if (!response.ok) throw new Error(body.error || 'Request failed.');
    return body;
  }
  function render(data) {
    document.querySelector('#root').textContent = data.workspaceRoot;
    document.querySelector('#fileCount').textContent = data.files.length + ' files';
    document.querySelector('#files').innerHTML = data.files.map(file =>
      '<li><span class="mono">' + escapeHtml(file) + '</span></li>'
    ).join('');
    document.querySelector('#references').innerHTML = data.references.map(reference => {
      const target = reference.kind === 'url'
        ? '<a href="' + escapeHtml(reference.value) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(reference.value) + '</a>'
        : '<span class="mono">' + escapeHtml(reference.value) + '</span>';
      return '<li><div class="row"><div><strong>' + escapeHtml(reference.title) + '</strong><br>' + target +
        '</div><button class="remove" type="button" data-remove="' + escapeHtml(reference.id) + '" aria-label="Remove ' + escapeHtml(reference.title) + '">Remove</button></div></li>';
    }).join('');
  }
  async function refresh() {
    try { setStatus('Refreshing...'); render(await api('/api/state')); setStatus('Artifacts loaded.'); }
    catch (error) { setStatus(error.message); }
  }
  document.querySelector('#refresh').addEventListener('click', refresh);
  document.querySelector('#referenceForm').addEventListener('submit', async event => {
    event.preventDefault();
    const title = document.querySelector('#title').value;
    const value = document.querySelector('#value').value;
    const kind = document.querySelector('#kind').value;
    try {
      setStatus('Saving reference...');
      render(await api('/api/references', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title, value, kind })
      }));
      event.target.reset();
      setStatus('Reference saved.');
    } catch (error) {
      setStatus(error.message);
    }
  });
  document.querySelector('#references').addEventListener('click', async event => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    try {
      setStatus('Removing reference...');
      render(await api('/api/references/' + encodeURIComponent(button.dataset.remove), { method: 'DELETE' }));
      setStatus('Reference removed.');
    } catch (error) {
      setStatus(error.message);
    }
  });
  refresh();
</script>
</body>
</html>`;

  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || '/', 'http://127.0.0.1');
      if (request.method === 'GET' && url.pathname === '/') {
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        response.end(html);
        return;
      }
      if (request.method === 'GET' && url.pathname === '/api/state') {
        sendJson(response, 200, await state());
        return;
      }
      if (request.method === 'POST' && url.pathname === '/api/references') {
        let body = '';
        for await (const chunk of request) body += chunk;
        if (body.length > 4096) { sendJson(response, 413, { error: 'Request too large.' }); return; }
        const input = JSON.parse(body);
        sendJson(response, 200, await addReference(input));
        return;
      }
      if (request.method === 'DELETE' && url.pathname.startsWith('/api/references/')) {
        const id = decodeURIComponent(url.pathname.slice('/api/references/'.length));
        sendJson(response, 200, await removeReference(id));
        return;
      }
      sendJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      if (error instanceof CanvasError) sendJson(response, 400, { error: error.message });
      else if (error instanceof SyntaxError) sendJson(response, 400, { error: 'Invalid JSON.' });
      else sendJson(response, 500, { error: error.message || 'Internal server error.' });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new CanvasError('server-error', 'Could not start the artifact canvas server.');
  }

  return {
    instanceId,
    url: `http://127.0.0.1:${address.port}/`,
    setWorkspace,
    refresh,
    addReference,
    removeReference,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
