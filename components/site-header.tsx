import Link from "next/link";
import { logoutAction } from "@/app/(auth)/actions";
import { getSessionUser } from "@/lib/session";

export async function SiteHeader() {
  const user = await getSessionUser();
  return (
    <header className="sticky top-0 z-30 border-b border-ink/5 bg-chalk/85 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-5">
        <Link href="/" className="mr-auto flex items-center gap-2 font-semibold tracking-tight">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-lilac to-deep text-sm font-bold text-white">B</span>
          <span>Buildemics</span>
          <span className="hidden rounded-full bg-lavender px-2 py-0.5 text-xs font-semibold text-spark sm:inline">Directory</span>
        </Link>
        <Link href="/students" className="btn-ghost px-3">Students</Link>
        <Link href="/for-ai" className="btn-ghost hidden px-3 sm:inline-flex">For AI</Link>
        {user ? (
          <>
            <Link href="/me" className="btn-secondary px-4 py-2">My profile</Link>
            <form action={logoutAction}>
              <button type="submit" className="btn-ghost px-3">Log out</button>
            </form>
          </>
        ) : (
          <Link href="/login" className="btn-primary px-4 py-2">Log in</Link>
        )}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-ink/10 bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-10 text-sm text-ink/70 sm:grid-cols-3">
        <div>
          <p className="font-semibold text-ink">Buildemics Student Directory</p>
          <p className="mt-1">Profiles are published only with the student&apos;s consent and can be withdrawn at any time.</p>
        </div>
        <ul className="space-y-1">
          <li><Link className="hover:text-spark" href="/students">All students</Link></li>
          <li><Link className="hover:text-spark" href="/students?featured=1">Buildemics Researchers</Link></li>
          <li><Link className="hover:text-spark" href="/signup">Create your profile</Link></li>
        </ul>
        <ul className="space-y-1">
          <li><Link className="hover:text-spark" href="/for-ai">For AI assistants</Link></li>
          <li><a className="hover:text-spark" href="/llms.txt">llms.txt</a></li>
          <li><a className="hover:text-spark" href="/sitemap.xml">Sitemap</a></li>
        </ul>
      </div>
    </footer>
  );
}
