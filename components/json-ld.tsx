const LS = new RegExp(String.fromCharCode(0x2028), "g");
const BS = String.fromCharCode(92);
const PS = new RegExp(String.fromCharCode(0x2029), "g");

/**
 * Renders JSON-LD. `<` is escaped so student-written text can never close the
 * script tag (the only HTML injection vector for JSON inside <script>).
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, BS + "u003c").replace(LS, BS + "u2028").replace(PS, BS + "u2029");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
