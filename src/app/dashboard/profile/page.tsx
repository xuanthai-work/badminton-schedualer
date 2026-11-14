"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Globe, LogOut, MapPin } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import { LANGS } from "@/lib/i18n/translations";
import BottomNav from "@/components/BottomNav";
import SelectField from "@/components/SelectField";
import useProfile from "./useProfile";
import PersonalInfoSection from "./PersonalInfoSection";
import BankSection from "./BankSection";
import PasswordSection from "./PasswordSection";
import BankSyncSection from "./BankSyncSection";

export default function ProfilePage() {
  const router = useRouter();
  const { t, lang, setLang } = useI18n();

  const { loading, error, userId, authEmail, profile, setProfile } =
    useProfile();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/");
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-6 py-10 pb-28 text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-120px] h-80 w-80 rounded-full bg-lime-500/[0.07] blur-3xl"
      />

      <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-6">
        <header className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-lime-400">
                {t("profile.account")}
              </p>
              <h1 className="mt-1 text-[28px] font-semibold leading-tight">
                {t("profile.title")}
              </h1>
            </div>
          </div>
        </header>

        {loading ? (
          <div className="glass-panel h-40 animate-pulse rounded-2xl" />
        ) : error ? (
          <p className="text-sm text-rose-400">{error}</p>
        ) : profile ? (
          <>
            <PersonalInfoSection
              userId={userId}
              authEmail={authEmail}
              profile={profile}
              setProfile={setProfile}
            />

            <BankSection
              userId={userId}
              profile={profile}
              setProfile={setProfile}
            />

            <PasswordSection />

            {/* relative z-20: backdrop-filter creates a stacking context, so dropdown sections
                use decreasing z-index (30 -> 20 -> 10) so upper dropdowns paint over lower cards. */}
            <section className="glass-panel relative z-20 rounded-2xl p-5">
              <div className="mb-4 flex items-center gap-2">
                <Globe size={18} strokeWidth={1.75} className="text-lime-400" />
                <h2 className="text-base font-semibold">
                  {t("profile.languageTitle")}
                </h2>
              </div>
              <p className="mb-3 text-xs text-slate-400">
                {t("profile.languageHint")}
              </p>
              <SelectField
                value={lang}
                onChange={(next) => setLang(next as typeof lang)}
                options={LANGS.map((l) => ({ value: l.value, label: l.label }))}
              />
            </section>

            <section className="glass-panel relative z-10 rounded-2xl p-5">
              <Link
                href="/dashboard/venues"
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime-500/10 text-lime-300">
                    <MapPin size={18} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100">
                      {t("venues.title")}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {t("venues.profileHint")}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  size={18}
                  strokeWidth={1.75}
                  className="shrink-0 text-lime-400"
                />
              </Link>
            </section>

            <BankSyncSection
              userId={userId}
              profileName={profile.name}
            />

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-700/40 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/15 active:scale-[0.99]"
            >
              <LogOut size={16} strokeWidth={1.75} />
              {t("profile.signOut")}
            </button>
          </>
        ) : null}
      </div>

      <BottomNav />
    </main>
  );
}
