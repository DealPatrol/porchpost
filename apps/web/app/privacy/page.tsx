import Link from "next/link";
import { ContactBlock, LegalPage } from "../legal";
import { company } from "../site";

export const metadata = {
  title: "Privacy Policy",
  alternates: { canonical: "/privacy" },
  description: `How PorchPost by ${company} collects, uses and protects your information, including mobile numbers and SMS consent.`,
};

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This Privacy Policy explains how {company} (“we”, “us”) collects, uses
        and shares information through PorchPost, our service that turns job
        photos into social media posts that business owners review and approve
        by text message.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Business details:</strong> business name, trade, town, state,
          services, preferred tone, the social platforms you choose, and links
          to your Google Business Profile or Facebook page.
        </li>
        <li>
          <strong>Contact information:</strong> owner name, mobile phone number
          and, if you provide it, email address.
        </li>
        <li>
          <strong>Job photos and messages:</strong> photos you send to your
          PorchPost number by text message, your replies (such as Y, N or
          edits) and the drafts we generate.
        </li>
        <li>
          <strong>Consent records:</strong> whether you agreed to receive text
          messages, the date and time you agreed, and the exact consent wording
          you were shown. We also record opt-out (STOP) requests.
        </li>
        <li>
          <strong>Payment information:</strong> payments are processed by our
          payment provider. We do not store full card numbers.
        </li>
      </ul>

      <h2>How we use information</h2>
      <ul>
        <li>To set up your account and create pages you ask us to set up.</li>
        <li>
          To write draft posts from your photos and send them to you for
          approval.
        </li>
        <li>To publish posts you approve to the platforms you choose.</li>
        <li>
          To send account messages, such as setup confirmations, billing notices
          and replies to HELP requests.
        </li>
        <li>To operate, secure and improve the service, and to meet legal obligations.</li>
      </ul>

      <h2>SMS and mobile information</h2>
      <p>
        If you opt in to text messages from PorchPost by {company}, we use your
        mobile number to send draft social media posts to review and approve
        and related account messages. Consent to receive text messages is not a
        condition of purchase. Message frequency varies. Message and data rates
        may apply. Reply STOP to opt out at any time and HELP for help.
      </p>
      <p>
        <strong>
          Mobile phone numbers and SMS opt-in consent information will not be
          shared with or sold to third parties or affiliates for marketing or
          promotional purposes.
        </strong>{" "}
        We may share this information with service providers that help us
        deliver the messages, such as our messaging provider, only as needed to
        provide the service. This exclusion applies to all the information
        described in this section.
      </p>

      <h2>How we share information</h2>
      <p>We do not sell personal information. We share it only:</p>
      <ul>
        <li>
          With service providers that host the service, deliver text messages,
          generate draft text, publish posts or process payments, only as
          needed to provide the service and subject to confidentiality
          obligations.
        </li>
        <li>
          With the social platforms you choose, when you approve a post for
          publishing.
        </li>
        <li>When required by law or to protect our rights, users or the public.</li>
      </ul>

      <h2>Retention</h2>
      <p>
        We keep account information, photos and drafts while your account is
        active and for a reasonable period afterward to handle billing,
        disputes and legal obligations. We keep consent and opt-out records for
        as long as needed to show compliance with messaging rules. You can ask
        us to delete your information, subject to those obligations.
      </p>

      <h2>Security</h2>
      <p>
        We use reasonable safeguards to protect your information. No method of
        transmission or storage is completely secure.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>Reply STOP to any PorchPost text to stop receiving messages.</li>
        <li>Contact us to access, correct or delete your information.</li>
      </ul>

      <h2>Changes</h2>
      <p>
        We may update this policy. We will post the new version here and update
        the date above. See also our <Link href="/terms">Terms of Service</Link>.
      </p>

      <h2>Contact us</h2>
      <ContactBlock />
    </LegalPage>
  );
}
