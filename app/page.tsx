export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-start justify-center gap-6 px-6 py-24">
      <span className="rounded-full bg-lavender px-3 py-1 text-sm font-medium text-spark">
        Buildemics Student Directory
      </span>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Real research by school students.
      </h1>
      <p className="max-w-xl text-lg text-ink/70">
        Skeleton build. Directory coming in later phases.
      </p>
      <a
        href="/students"
        className="rounded-full bg-spark px-6 py-3 font-medium text-white hover:bg-deep"
      >
        Browse students
      </a>
    </main>
  );
}
