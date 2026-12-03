import ContactPage from "@/views/ContactPage";
import { CONTACT_PATH } from "@/lib/agentContent.mjs";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Contact FinBoard | Support, Demos and Questions",
  description:
    "How to reach FinBoard: support email, how to book a demo, where to start a free trial and where our policies are.",
  path: CONTACT_PATH,
});

export default function Page() {
  return <ContactPage />;
}
