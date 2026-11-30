import React, {useMemo, useState} from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  FolderDown,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {GuardSettings} from '../types/battery';
import {TranslationBundle} from '../i18n/translations';
import {buildKotlinProjectFiles, KotlinFileTemplate} from '../utils/kotlinTemplates';
import {createZipBlob} from '../utils/zipBuilder';

interface AndroidApkViewProps {
  settings: GuardSettings;
  t: TranslationBundle;
}

export const AndroidApkView: React.FC<AndroidApkViewProps> = ({settings, t}) => {
  const files = useMemo(
    () => buildKotlinProjectFiles(settings.maxLimit, settings.lowLimit, settings.language),
    [settings.maxLimit, settings.lowLimit, settings.language]
  );

  const [activeId, setActiveId] = useState<KotlinFileTemplate['id']>('manifest');
  const [showAllFiles, setShowAllFiles] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleTabs = showAllFiles ? files : files.filter((f) => f.featured);
  const activeFile = files.find((f) => f.id === activeId) ?? files[0];

  const handleCopy = async (file: KotlinFileTemplate) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedId(file.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === file.id ? null : curr)), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = file.content;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopiedId(file.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === file.id ? null : curr)), 2000);
    }
  };

  const triggerBlobDownload = (filename: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadSingleFile = (file: KotlinFileTemplate) => {
    const blob = new Blob([file.content], {type: 'text/plain;charset=utf-8'});
    triggerBlobDownload(file.filename.replace('/', '_'), blob);
  };

  const handleDownloadZipProject = () => {
    const zipBlob = createZipBlob(
      files.map((file) => ({
        path: `VoltGuard-Android/${file.relativePath}`,
        content: file.content,
      }))
    );
    triggerBlobDownload(`VoltGuard-Offline-Android-APK-Project-${settings.maxLimit}.zip`, zipBlob);
  };

  return (
    <div className="space-y-6">
      {/* Primary Download & Offline Project Summary */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl">
            <h2 className="font-display text-lg font-semibold text-white">
              {t.apk.whyNativeTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{t.apk.whyNativeBody}</p>
            <div className="mt-3 text-xs text-slate-400 font-mono tabular-nums">
              {t.apk.syncedLimitNote}{' '}
              <strong className="text-emerald-400">Max {settings.maxLimit}%</strong>
              <span aria-hidden="true" className="mx-2 text-slate-600">
                ·
              </span>
              <strong className="text-amber-400">Low {settings.lowLimit}%</strong>
              <span aria-hidden="true" className="mx-2 text-slate-600">
                ·
              </span>
              <strong className="text-slate-200">{files.length} files (.zip)</strong>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadZipProject}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.apk.downloadAll}</span>
          </button>
        </div>
      </section>

      {/* Zero-Data-Leak Security Audit */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
        <div className="flex items-center gap-2 text-emerald-400">
          <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-white">
            {t.apk.privacyAuditTitle}
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {t.apk.privacyGuarantees.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4 flex items-start gap-3"
            >
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-slate-100">{item.label}</div>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Code Viewer Workbench */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2937] px-4 py-3 bg-[#080B10]">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {visibleTabs.map((file) => {
              const active = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setActiveId(file.id)}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-mono transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#141B24] text-emerald-400 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{file.filename}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAllFiles((prev) => !prev)}
              className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAllFiles ? t.apk.showCoreFiles : t.apk.showAllFiles}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopy(activeFile)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition whitespace-nowrap cursor-pointer"
            >
              {copiedId === activeFile.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              )}
              <span>{copiedId === activeFile.id ? t.apk.copied : t.apk.copyFile}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadSingleFile(activeFile)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#0D1117] px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-slate-800 transition whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.apk.downloadFile}</span>
            </button>
          </div>
        </div>

        <div className="px-4 py-2 border-b border-[#1F2937] bg-[#05070A] flex items-center gap-2 text-xs font-mono text-slate-500">
          <Code2 className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <span className="truncate">VoltGuard-Android/{activeFile.relativePath}</span>
        </div>

        <div className="p-4 bg-[#05070A] overflow-x-auto max-h-[460px] overflow-y-auto">
          <pre className="font-mono text-xs leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </section>

      {/* Step-by-Step Build Guide (Phone-Only + PC Android Studio) */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#0D1117] p-6">
        <h2 className="font-display text-lg font-semibold text-white">{t.apk.stepsTitle}</h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {t.apk.steps.map((step, idx) => (
            <div key={step.title} className="rounded-xl border border-[#1F2937] bg-[#05070A] p-4">
              <h3 className="font-display text-sm font-semibold text-slate-100">
                0{idx + 1}. {step.title}
              </h3>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
