import Link from "next/link";
import { ContactBlock, LegalPage } from "../legal";
import { company } from "../site";
import { PRICE_PER_PLATFORM } from "../consent";

export const metadata = {
  title: "Terms of Service",
  alternates: { canonical: "/terms" },
  description: `Terms of Service and SMS Terms for PorchPost by ${company}.`,
};

export default function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These Terms of Service govern your use of PorchPost, provided by{" "}
        {company} (“we”, “us”). By signing up or using PorchPost you agree to
        these terms.
      </p>

      <h2>The service</h2>
      <p>
        PorchPost turns job photos you send by text message into draft social
        media posts for your business. You review each draft and approve,
        decline or edit it before it is published to the platforms you choose.
      </p>

      <h2>Pricing and billing</h2>
      <p>
        PorchPost costs ${PRICE_PER_PLATFORM}/month per platform. Facebook is
        the base platform, and each additional platform adds $
        {PRICE_PER_PLATFORM}/month. If you do not have a page on a selected
        platform, setup of that page is included. Subscriptions renew monthly
        until cancelled. See <Link href="/pricing">Pricing</Link>.
      </p>

      <h2>SMS Terms</h2>
      <ul>
        <li>
          <strong>Program name:</strong> PorchPost by {company}.
        </li>
        <li>
          <strong>Description:</strong> The business owner texts job photos to
          their PorchPost number and receives draft social media posts to
          approve. Reply Y to approve a draft, N to decline it, or reply with
          your edits. You may also receive related account messages.
        </li>
        <li>
          <strong>Message frequency varies</strong> depending on how many
          photos you send and drafts you review.
        </li>
        <li>
          <strong>Message and data rates may apply.</strong>
        </li>
        <li>
          <strong>Reply STOP to opt out</strong> at any time. You will receive
          one message confirming the opt-out and no further messages unless you
          opt in again.
        </li>
        <li>
          <strong>Reply HELP for help.</strong> You can also contact us using
          the details below.
        </li>
        <li>
          <strong>Consent is not a condition of purchase.</strong>
        </li>
        <li>
          Supported carriers are not liable for delayed or undelivered
          messages.
        </li>
        <li>
          See our <Link href="/privacy">Privacy Policy</Link> for how we handle
          your mobile number and consent information.
        </li>
      </ul>

      <h2>Your content</h2>
      <p>
        You keep ownership of the photos and information you send. You give us
        permission to use them to provide the service, including generating
        drafts and publishing posts you approve. You are responsible for having
        the rights to the content you send and for the posts you approve.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not use PorchPost to send unlawful, misleading or infringing content,
        or to message anyone who has not agreed to receive messages.
      </p>

      <h2>Disclaimers and limitation of liability</h2>
      <p>
        PorchPost is provided “as is”. We do not guarantee any level of
        traffic, leads or results. To the fullest extent permitted by law, our
        total liability for any claim is limited to the amount you paid us in
        the three months before the claim.
      </p>

      <h2>Changes and termination</h2>
      <p>
        We may update these terms by posting a new version here and updating
        the date above. You may cancel at any time. We may suspend accounts
        that violate these terms.
      </p>

      <h2>Contact us</h2>
      <ContactBlock />
    </LegalPage>
  );
}
