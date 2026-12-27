import JSZip from 'jszip';

export interface AndroidFileEntry {
  path: string; // relative path inside android project ZIP
  content: string;
  sizeBytes: number;
}

const mainGlob = import.meta.glob('/android/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const githubGlob = import.meta.glob('/android/.github/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

// Explicit fallback import for gradlew (no file extension) and workflow YAML
import gradlewRaw from '../../android/gradlew?raw';
import workflowRaw from '../../android/.github/workflows/build-apk.yml?raw';

let cachedFiles: AndroidFileEntry[] | null = null;

export function getAndroidProjectFiles(): AndroidFileEntry[] {
  if (cachedFiles) return cachedFiles;

  const map = new Map<string, string>();
  const addEntry = (fullPath: string, content: string) => {
    const rel = fullPath.replace(/^\/android\//, '');
    if (rel && typeof content === 'string') {
      map.set(rel, content);
    }
  };

  Object.entries(mainGlob).forEach(([k, v]) => addEntry(k, v));
  Object.entries(githubGlob).forEach(([k, v]) => addEntry(k, v));
  map.set('gradlew', gradlewRaw);
  map.set('.github/workflows/build-apk.yml', workflowRaw);

  const encoder = new TextEncoder();
  cachedFiles = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, content]) => ({
      path,
      content,
      sizeBytes: encoder.encode(content).byteLength,
    }));

  return cachedFiles;
}

export async function downloadAndroidProjectZip(): Promise<void> {
  const files = getAndroidProjectFiles();
  const zip = new JSZip();

  for (const file of files) {
    const isExecutable = file.path === 'gradlew';
    zip.file(file.path, file.content, isExecutable ? { unixPermissions: '755' } : undefined);
  }

  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ChromaNote-Android-Kotlin.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
