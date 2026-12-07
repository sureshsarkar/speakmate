import { useState } from 'react';
import { CheckCircle2, Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { Sheet } from './ui';
import { APK_URL, isAndroidBrowser, isIos, promptInstall, usePwa } from '../lib/pwa';
import { useAppStore } from '../store/appStore';

/** Shared install logic: native dialog when the browser offers it, otherwise manual steps. */
function useInstall() {
  const { canPrompt, installed } = usePwa();
  const toast = useAppStore((s) => s.toast);
  const appName = useAppStore((s) => s.config?.appName) || 'SpeakMate';
  const [help, setHelp] = useState(false);
  // On Android phones we offer the real Android app (APK) instead of the PWA install.
  const apk = isAndroidBrowser();
  const install = async () => {
    if (apk) {
      downloadApk();
      return setHelp(true);
    }
    if (!canPrompt) return setHelp(true);
    const outcome = await promptInstall();
    if (outcome === 'accepted') toast(`${appName} is being installed...`, 'success');
  };
  return { installed, appName, install, help, setHelp, apk };
}

function downloadApk() {
  const a = document.createElement('a');
  a.href = APK_URL;
  a.download = 'SpeakMate.apk';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** "Install app" card for the Profile page. Always does something useful. */
export default function InstallApp() {
  const { installed, appName, install, help, setHelp, apk } = useInstall();

  if (installed) {
    return (
      <section className="card flex items-center gap-3">
        <CheckCircle2 className="h-6 w-6 shrink-0 text-secondary" />
        <div>
          <p className="font-extrabold text-secondary">{appName} is installed</p>
          <p className="text-xs text-ink/55">You are using the installed app.</p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="card flex items-center gap-3 !bg-secondary text-white">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-secondary">
          <Smartphone className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">Get the {appName} app</p>
          <p className="text-xs text-white/65">{apk ? 'Download the Android app for one-tap access.' : 'Install it on your phone or computer for one-tap access.'}</p>
        </div>
        <button onClick={install} className="btn-primary btn-sm shrink-0">
          <Download className="h-4 w-4" /> Install
        </button>
      </section>

      <InstallHelp open={help} onClose={() => setHelp(false)} appName={appName} apk={apk} />
    </>
  );
}

/** Top-of-Home install banner. Hidden once installed, or for 7 days after being dismissed. */
const DISMISS_KEY = 'sm_install_banner_dismissed';
const DISMISS_MS = 7 * 24 * 3600 * 1000;
const dismissedRecently = () => {
  try {
    return Date.now() - Number(localStorage.getItem(DISMISS_KEY) || 0) < DISMISS_MS;
  } catch {
    return false;
  }
};

export function InstallBanner() {
  const { installed, appName, install, help, setHelp, apk } = useInstall();
  const [hidden, setHidden] = useState(dismissedRecently);
  if (installed || hidden) return null;
  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setHidden(true);
  };
  return (
    <>
      <section className="flex items-center gap-3 rounded-3xl bg-secondary p-3 pr-2 text-white shadow-card">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-secondary">
          <Smartphone className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-tight">Install the {appName} {apk ? 'Android ' : ''}app</p>
          <p className="text-xs leading-tight text-white/65">Faster access, full-screen, from your home screen.</p>
        </div>
        <button onClick={install} className="btn-primary btn-sm shrink-0">
          <Download className="h-4 w-4" /> Install
        </button>
        <button onClick={close} aria-label="Dismiss install banner" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </section>
      <InstallHelp open={help} onClose={() => setHelp(false)} appName={appName} apk={apk} />
    </>
  );
}

function InstallHelp({ open, onClose, appName, apk }) {
  return (
    <>
      <Sheet open={open} onClose={onClose} title={`Install ${appName}`}>
        {apk ? (
          <div className="space-y-3 text-sm">
            <p className="text-ink/70">The {appName} Android app is downloading (<b>SpeakMate.apk</b>).</p>
            <ol className="space-y-3">
              <li className="flex items-start gap-3">
                <Download className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> <span>When it finishes, tap the download notification (or open <b>Downloads</b>) and open <b>SpeakMate.apk</b>.</span>
              </li>
              <li className="flex items-start gap-3">
                <MoreVertical className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> <span>If Android asks, allow <b>Install unknown apps</b> for your browser, then go back.</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> <span>Tap <b>Install</b>, then <b>Open</b>. Allow the microphone on your first call.</span>
              </li>
            </ol>
            <a href={APK_URL} download="SpeakMate.apk" className="btn-primary w-full">
              <Download className="h-4 w-4" /> Download again
            </a>
          </div>
        ) : isIos() ? (
          <ol className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <Share className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> Open this page in <b>Safari</b> and tap the <b>Share</b> button.
            </li>
            <li className="flex items-start gap-3">
              <PlusSquare className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> Choose <b>Add to Home Screen</b>.
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> Tap <b>Add</b>. {appName} appears on your home screen.
            </li>
          </ol>
        ) : (
          <div className="space-y-3 text-sm">
            <p className="text-ink/70">Your browser did not offer the install dialog yet. You can install from the browser menu:</p>
            <ol className="space-y-3">
              <li className="flex items-start gap-3">
                <MoreVertical className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> <span><b>Chrome / Edge:</b> open the <b>⋮</b> menu, then <b>Install {appName}</b> (or the install icon in the address bar on desktop).</span>
              </li>
              <li className="flex items-start gap-3">
                <PlusSquare className="mt-0.5 h-5 w-5 shrink-0 text-secondary" /> <span><b>Android:</b> menu, then <b>Add to Home screen</b> / <b>Install app</b>.</span>
              </li>
            </ol>
            <p className="rounded-2xl bg-light p-3 text-xs text-ink/55">Installing requires HTTPS and a supported browser. Firefox on desktop does not support installing web apps.</p>
          </div>
        )}
      </Sheet>
    </>
  );
}
