import { permanentRedirect } from "next/navigation";

export default function TermsAndConditionsRedirectPage() {
  permanentRedirect("/terms");
}
